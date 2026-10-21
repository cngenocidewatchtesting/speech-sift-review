CREATE TABLE public.app_api_keys (name text PRIMARY KEY CHECK (name IN ('INGEST_API_KEY','REDDIT_CLIENT_ID','REDDIT_CLIENT_SECRET','REDDIT_USER_AGENT')), value text NOT NULL CHECK (length(value) BETWEEN 1 AND 4000), updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid);
GRANT ALL ON public.app_api_keys TO service_role;
REVOKE ALL ON public.app_api_keys FROM anon, authenticated;
ALTER TABLE public.app_api_keys ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.app_api_keys IS 'Write-only key store; values are only read by server code with the service role. No client policies on purpose.';