CREATE OR REPLACE FUNCTION public.acquire_collection_lease(job_name text, owner_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE acquired integer;
BEGIN
 INSERT INTO public.collection_jobs(name) VALUES(job_name) ON CONFLICT DO NOTHING;
 UPDATE public.collection_jobs SET lease_until=now()+interval '30 minutes',lease_owner=owner_id,last_run_at=now() WHERE name=job_name AND NOT paused AND (lease_until IS NULL OR lease_until<now());
 GET DIAGNOSTICS acquired=ROW_COUNT;
 RETURN acquired>0;
END $$;
REVOKE ALL ON FUNCTION public.acquire_collection_lease(text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.acquire_collection_lease(text,uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.renew_collection_lease(job_name text, owner_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE renewed integer;
BEGIN
 UPDATE public.collection_jobs SET lease_until=now()+interval '30 minutes' WHERE name=job_name AND lease_owner=owner_id AND NOT paused AND lease_until>now();
 GET DIAGNOSTICS renewed=ROW_COUNT;
 RETURN renewed>0;
END $$;
REVOKE ALL ON FUNCTION public.renew_collection_lease(text,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.renew_collection_lease(text,uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.validate_review_input() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF length(trim(new.notes)) NOT BETWEEN 1 AND 4000 THEN RAISE EXCEPTION 'Review rationale must be 1–4000 characters'; END IF;
 IF length(coalesce(new.final_target_group,''))>200 THEN RAISE EXCEPTION 'Target group must be at most 200 characters'; END IF;
 IF new.final_label IS NOT NULL AND new.final_label NOT IN ('incitement_to_genocide','violent_threat','dehumanization','hate_speech','genocide_denial_or_glorification','not_violating','genocide_support') THEN RAISE EXCEPTION 'Invalid review category'; END IF;
 RETURN new;
END $$;
CREATE TRIGGER validate_review_input BEFORE INSERT ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.validate_review_input();
ALTER TABLE public.ai_classifications ADD CONSTRAINT monitor_label_valid CHECK(label IS NULL OR label IN ('incitement_to_genocide','violent_threat','dehumanization','hate_speech','genocide_denial_or_glorification','not_violating','genocide_support'));
CREATE OR REPLACE FUNCTION public.validate_watchlist_language() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF new.language !~ '^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$' THEN RAISE EXCEPTION 'Use a language code such as en or sv'; END IF;
 RETURN new;
END $$;
CREATE TRIGGER validate_watchlist_language BEFORE INSERT OR UPDATE ON public.watchlist FOR EACH ROW EXECUTE FUNCTION public.validate_watchlist_language();
CREATE OR REPLACE FUNCTION public.validate_monitor_result() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF new.label IS NOT NULL AND new.confidence NOT BETWEEN 0 AND 1 THEN RAISE EXCEPTION 'Invalid confidence'; END IF;
 IF new.is_counter_speech_or_reporting AND new.label IS NOT NULL AND new.label!='not_violating' THEN RAISE EXCEPTION 'Counter-speech or reporting must not violate'; END IF;
 RETURN new;
END $$;
CREATE TRIGGER validate_monitor_result BEFORE INSERT OR UPDATE ON public.ai_classifications FOR EACH ROW EXECUTE FUNCTION public.validate_monitor_result();