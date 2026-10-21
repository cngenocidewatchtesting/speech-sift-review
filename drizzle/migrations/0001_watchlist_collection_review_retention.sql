CREATE TABLE public.watchlist (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), phrase text NOT NULL CHECK (length(trim(phrase)) BETWEEN 1 AND 200), language text NOT NULL DEFAULT 'en' CHECK (length(language) BETWEEN 2 AND 35), category text NOT NULL CHECK (category IN ('incitement_to_genocide','violent_threat','dehumanization','hate_speech','genocide_denial_or_glorification','not_violating')), enabled boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(phrase,language,category)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.watchlist TO authenticated;
GRANT ALL ON public.watchlist TO service_role;
ALTER TABLE public.watchlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff watchlist" ON public.watchlist FOR ALL TO authenticated USING(public.is_staff(auth.uid())) WITH CHECK(public.is_staff(auth.uid()));
CREATE TABLE public.collection_settings (
 id text PRIMARY KEY DEFAULT 'main' CHECK(id='main'), bluesky_enabled boolean NOT NULL DEFAULT true, reddit_enabled boolean NOT NULL DEFAULT false, retention_enabled boolean NOT NULL DEFAULT true, rejected_retention_days integer NOT NULL DEFAULT 30 CHECK(rejected_retention_days BETWEEN 1 AND 365), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE ON public.collection_settings TO authenticated;
GRANT ALL ON public.collection_settings TO service_role;
ALTER TABLE public.collection_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff settings read" ON public.collection_settings FOR SELECT TO authenticated USING(public.is_staff(auth.uid()));
CREATE POLICY "staff settings insert" ON public.collection_settings FOR INSERT TO authenticated WITH CHECK(public.is_staff(auth.uid()));
CREATE POLICY "staff settings update" ON public.collection_settings FOR UPDATE TO authenticated USING(public.is_staff(auth.uid())) WITH CHECK(public.is_staff(auth.uid()));
CREATE TABLE public.collection_jobs (
 name text PRIMARY KEY, lease_until timestamptz, lease_owner uuid, paused boolean NOT NULL DEFAULT false, pause_kind text, message text, last_run_at timestamptz, last_success_at timestamptz, last_inserted integer NOT NULL DEFAULT 0, cursor integer NOT NULL DEFAULT 0
);
GRANT SELECT ON public.collection_jobs TO authenticated;
GRANT ALL ON public.collection_jobs TO service_role;
ALTER TABLE public.collection_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff job read" ON public.collection_jobs FOR SELECT TO authenticated USING(public.is_staff(auth.uid()));
ALTER TABLE public.posts ADD COLUMN matched_phrases text[] NOT NULL DEFAULT '{}', ADD COLUMN status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','classified','confirmed','rejected','escalated')), ADD COLUMN rejected_at timestamptz, ADD COLUMN classification_error text;
ALTER TABLE public.ai_classifications ADD COLUMN label text, ADD COLUMN is_counter_speech_or_reporting boolean NOT NULL DEFAULT false;
ALTER TABLE public.reviews ADD COLUMN final_label text;
UPDATE public.ai_classifications SET label=CASE category::text WHEN 'none' THEN 'not_violating' WHEN 'genocide_incitement' THEN 'incitement_to_genocide' WHEN 'genocide_denial_glorification' THEN 'genocide_denial_or_glorification' ELSE category::text END, is_counter_speech_or_reporting=context_type::text IN ('quote','news_reporting','counter_speech','satire');
UPDATE public.reviews SET final_label=CASE final_category::text WHEN 'none' THEN 'not_violating' WHEN 'genocide_incitement' THEN 'incitement_to_genocide' WHEN 'genocide_denial_glorification' THEN 'genocide_denial_or_glorification' ELSE final_category::text END;
UPDATE public.posts p SET status=CASE WHEN EXISTS(SELECT 1 FROM public.reviews r WHERE r.post_id=p.id AND r.decision='confirm') THEN 'confirmed' WHEN EXISTS(SELECT 1 FROM public.reviews r WHERE r.post_id=p.id AND r.decision='reject') THEN 'rejected' WHEN EXISTS(SELECT 1 FROM public.reviews r WHERE r.post_id=p.id AND r.decision='unsure') THEN 'escalated' WHEN EXISTS(SELECT 1 FROM public.ai_classifications a WHERE a.post_id=p.id) THEN 'classified' ELSE 'pending' END, rejected_at=(SELECT max(reviewed_at) FROM public.reviews r WHERE r.post_id=p.id AND r.decision='reject');
CREATE INDEX posts_pending_idx ON public.posts(collected_at) WHERE status='pending';
CREATE INDEX posts_rejected_retention_idx ON public.posts(rejected_at) WHERE status='rejected';
CREATE OR REPLACE FUNCTION public.review_to_library() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM 1 FROM public.posts WHERE id=new.post_id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM public.library_entries WHERE post_id=new.post_id) THEN RAISE EXCEPTION 'Post is already confirmed'; END IF;
 IF new.decision='confirm' THEN
  IF new.final_label='not_violating' OR new.final_category='none' THEN RAISE EXCEPTION 'Non-violating posts cannot be confirmed'; END IF;
  INSERT INTO public.library_entries(post_id,review_id) VALUES(new.post_id,new.id);
 END IF;
 UPDATE public.posts SET status=CASE new.decision WHEN 'confirm' THEN 'confirmed' WHEN 'reject' THEN 'rejected' ELSE 'escalated' END, rejected_at=CASE WHEN new.decision='reject' THEN now() ELSE NULL END WHERE id=new.post_id;
 RETURN new;
END $$;
CREATE OR REPLACE FUNCTION public.acquire_collection_lease(job_name text, owner_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE acquired boolean;
BEGIN
 INSERT INTO public.collection_jobs(name) VALUES(job_name) ON CONFLICT DO NOTHING;
 UPDATE public.collection_jobs SET lease_until=now()+interval '5 minutes', lease_owner=owner_id,last_run_at=now() WHERE name=job_name AND NOT paused AND (lease_until IS NULL OR lease_until<now());
 GET DIAGNOSTICS acquired=ROW_COUNT;
 RETURN acquired;
END $$;
REVOKE ALL ON FUNCTION public.acquire_collection_lease(text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.acquire_collection_lease(text,uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.save_post_classification(p_id uuid, result jsonb, model_id text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE current_status text; legacy public.speech_category;
BEGIN
 SELECT status INTO current_status FROM public.posts WHERE id=p_id FOR UPDATE;
 IF current_status IS DISTINCT FROM 'pending' THEN RETURN false; END IF;
 legacy=CASE result->>'label' WHEN 'not_violating' THEN 'none'::public.speech_category WHEN 'incitement_to_genocide' THEN 'genocide_incitement'::public.speech_category WHEN 'genocide_denial_or_glorification' THEN 'genocide_denial_glorification'::public.speech_category ELSE 'hate_speech'::public.speech_category END;
 INSERT INTO public.ai_classifications(post_id,category,label,target_group,severity,context_type,confidence,rationale,model,is_counter_speech_or_reporting) VALUES(p_id,legacy,result->>'label',result->>'target_group',1,CASE WHEN (result->>'is_counter_speech_or_reporting')::boolean THEN 'counter_speech'::public.context_type ELSE 'original'::public.context_type END,(result->>'confidence')::numeric,result->>'short_reason',model_id,(result->>'is_counter_speech_or_reporting')::boolean);
 UPDATE public.posts SET status='classified',classification_error=NULL WHERE id=p_id;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.save_post_classification(uuid,jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_post_classification(uuid,jsonb,text) TO service_role;
CREATE OR REPLACE FUNCTION public.resume_collection_classifier() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 UPDATE public.collection_jobs SET paused=false,pause_kind=NULL,message=NULL,lease_until=NULL WHERE name='classifier';
END $$;
REVOKE ALL ON FUNCTION public.resume_collection_classifier() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.resume_collection_classifier() TO authenticated;
CREATE OR REPLACE FUNCTION public.delete_expired_rejected_posts() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE affected integer;
BEGIN
 CREATE TEMP TABLE expired_rejected_ids ON COMMIT DROP AS SELECT p.id FROM public.posts p LEFT JOIN public.collection_settings s ON s.id='main' WHERE p.status='rejected' AND coalesce(s.retention_enabled,true) AND p.rejected_at<=now()-make_interval(days=>coalesce(s.rejected_retention_days,30)) AND NOT EXISTS(SELECT 1 FROM public.library_entries l WHERE l.post_id=p.id) LIMIT 1000;
 DELETE FROM public.ai_classifications WHERE post_id IN(SELECT id FROM expired_rejected_ids);
 DELETE FROM public.reviews WHERE post_id IN(SELECT id FROM expired_rejected_ids);
 DELETE FROM public.posts WHERE id IN(SELECT id FROM expired_rejected_ids) AND status='rejected';
 GET DIAGNOSTICS affected=ROW_COUNT;
 RETURN affected;
END $$;
REVOKE ALL ON FUNCTION public.delete_expired_rejected_posts() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.delete_expired_rejected_posts() TO service_role;