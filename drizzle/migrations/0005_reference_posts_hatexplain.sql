CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
CREATE TABLE public.reference_posts (
  id text PRIMARY KEY,
  source text NOT NULL DEFAULT 'hatexplain',
  text text NOT NULL,
  majority_label text NOT NULL,
  label_votes jsonb NOT NULL DEFAULT '{}'::jsonb,
  targets text[] NOT NULL DEFAULT '{}',
  rationale_tokens text[] NOT NULL DEFAULT '{}'
);
GRANT SELECT ON public.reference_posts TO authenticated;
GRANT ALL ON public.reference_posts TO service_role;
ALTER TABLE public.reference_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff reference read" ON public.reference_posts FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE INDEX reference_posts_text_trgm ON public.reference_posts USING gist (text extensions.gist_trgm_ops);

CREATE OR REPLACE FUNCTION public.similar_reference_posts(q text, k integer DEFAULT 5)
RETURNS TABLE(id text, text text, majority_label text, targets text[], rationale_tokens text[], similarity real)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT r.id, r.text, r.majority_label, r.targets, r.rationale_tokens, extensions.similarity(r.text, q)
  FROM public.reference_posts r
  ORDER BY r.text OPERATOR(extensions.<->) q
  LIMIT least(greatest(k, 1), 10)
$$;
REVOKE EXECUTE ON FUNCTION public.similar_reference_posts(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.similar_reference_posts(text, integer) TO service_role;

ALTER TABLE public.analyses ADD COLUMN reference_ids text[];
ALTER TABLE public.watchlist ADD COLUMN source text;