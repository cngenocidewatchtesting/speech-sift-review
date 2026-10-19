create type public.app_role as enum ('admin','reviewer');
create type public.speech_category as enum ('none','hate_speech','genocide_incitement','genocide_support','genocide_denial_glorification');
create type public.context_type as enum ('original','quote','news_reporting','counter_speech','satire','unclear');
create type public.review_decision as enum ('confirm','reject','unsure');
create type public.library_status as enum ('active','corrected','withdrawn');
create type public.correction_status as enum ('open','resolved');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id)
$$;

create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid());
create policy "own roles read" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  insert into public.user_roles (user_id, role) values (new.id, 'reviewer');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  post_url text not null,
  external_id text not null,
  author_handle_hash text,
  text text not null,
  language text,
  posted_at timestamptz,
  parent_text text,
  archive_url text,
  collected_at timestamptz not null default now(),
  unique (platform, external_id)
);
create table public.ai_classifications (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  category public.speech_category not null,
  target_group text,
  severity int check (severity between 1 and 4),
  context_type public.context_type not null default 'unclear',
  confidence numeric check (confidence between 0 and 1),
  rationale text,
  model text,
  created_at timestamptz not null default now()
);
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  reviewer_id uuid not null default auth.uid(),
  decision public.review_decision not null,
  final_category public.speech_category,
  final_target_group text,
  final_severity int check (final_severity between 1 and 4),
  notes text not null check (length(trim(notes)) > 0),
  reviewed_at timestamptz not null default now()
);
create table public.library_entries (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  review_id uuid not null unique references public.reviews(id) on delete cascade,
  status public.library_status not null default 'active',
  exported_at timestamptz,
  export_batch_id text,
  created_at timestamptz not null default now()
);
create table public.corrections (
  id uuid primary key default gen_random_uuid(),
  library_entry_id uuid not null references public.library_entries(id) on delete cascade,
  requested_by uuid not null default auth.uid(),
  reason text not null,
  status public.correction_status not null default 'open',
  resolution_notes text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.posts, public.ai_classifications, public.reviews, public.library_entries, public.corrections to authenticated;
grant all on public.posts, public.ai_classifications, public.reviews, public.library_entries, public.corrections to service_role;
alter table public.posts enable row level security;
alter table public.ai_classifications enable row level security;
alter table public.reviews enable row level security;
alter table public.library_entries enable row level security;
alter table public.corrections enable row level security;

create policy "staff read" on public.posts for select to authenticated using (public.is_staff(auth.uid()));
create policy "admin write" on public.posts for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "staff read" on public.ai_classifications for select to authenticated using (public.is_staff(auth.uid()));
create policy "admin write" on public.ai_classifications for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "staff read" on public.reviews for select to authenticated using (public.is_staff(auth.uid()));
create policy "reviewer insert own" on public.reviews for insert to authenticated with check (reviewer_id = auth.uid() and public.is_staff(auth.uid()));
create policy "staff read" on public.library_entries for select to authenticated using (public.is_staff(auth.uid()));
create policy "staff update" on public.library_entries for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "staff read" on public.corrections for select to authenticated using (public.is_staff(auth.uid()));
create policy "staff insert" on public.corrections for insert to authenticated with check (requested_by = auth.uid() and public.is_staff(auth.uid()));
create policy "staff update" on public.corrections for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

create or replace function public.review_to_library()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.decision = 'confirm' then
    insert into public.library_entries (post_id, review_id) values (new.post_id, new.id);
  end if;
  return new;
end $$;
create trigger on_review_confirm after insert on public.reviews for each row execute function public.review_to_library();

insert into public.posts (platform, post_url, external_id, author_handle_hash, text, language, posted_at, parent_text, archive_url) values
('x','https://example.org/post/1001','1001','a1b2c3','[Sample flagged post 1 — placeholder text for testing the review flow]','en', now() - interval '3 days','[Parent thread context placeholder]','https://web.archive.org/example/1001'),
('telegram','https://example.org/post/1002','1002','d4e5f6','[Sample flagged post 2 — placeholder text]','de', now() - interval '2 days',null,'https://web.archive.org/example/1002'),
('facebook','https://example.org/post/1003','1003','g7h8i9','[Sample flagged post 3 — placeholder text, quoted from a news article]','en', now() - interval '2 days','[News article headline placeholder]',null),
('x','https://example.org/post/1004','1004','j1k2l3','[Sample flagged post 4 — placeholder text]','fr', now() - interval '1 day',null,'https://web.archive.org/example/1004'),
('tiktok','https://example.org/post/1005','1005','m4n5o6','[Sample flagged post 5 — placeholder text, possibly satire]','sv', now() - interval '6 hours','[Parent reply placeholder]',null);

insert into public.ai_classifications (post_id, category, target_group, severity, context_type, confidence, rationale, model)
select id, c.category::public.speech_category, c.tg, c.sev, c.ctx::public.context_type, c.conf, c.rat, 'demo-classifier-v1'
from public.posts p join (values
 ('1001','genocide_incitement','Group A',4,'original',0.91,'Explicit call to violence against a protected group (demo).'),
 ('1002','hate_speech','Group B',2,'original',0.72,'Dehumanising language toward a group (demo).'),
 ('1003','hate_speech','Group A',2,'news_reporting',0.55,'Quotes hateful language inside reporting (demo).'),
 ('1004','genocide_denial_glorification','Group C',3,'original',0.83,'Glorifies a past atrocity (demo).'),
 ('1005','hate_speech','Group B',1,'satire',0.41,'Possible satire; low confidence (demo).')
) as c(ext, category, tg, sev, ctx, conf, rat) on p.external_id = c.ext;