CREATE TABLE public.analyses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE UNIQUE,
 language text NOT NULL, is_hate_speech boolean NOT NULL, category text NOT NULL CHECK(category IN ('none','dehumanizing','stereotyping','slur','incitement','genocide_support','conspiracy','other')), target_group text, severity integer NOT NULL CHECK(severity BETWEEN 1 AND 5), context_note text NOT NULL, action text NOT NULL CHECK(action IN ('reply','skip','escalate')), action_reason text NOT NULL, reply_strategy text CHECK(reply_strategy IN ('question','context','empathy','counterexample')), draft_reply text, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')), final_reply text, reviewer_note text, reviewed_by uuid, reviewed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,UPDATE ON public.analyses TO authenticated;
GRANT ALL ON public.analyses TO service_role;
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff analyses read" ON public.analyses FOR SELECT TO authenticated USING(public.is_staff(auth.uid()));
CREATE POLICY "staff analyses review" ON public.analyses FOR UPDATE TO authenticated USING(public.is_staff(auth.uid())) WITH CHECK(public.is_staff(auth.uid()));
CREATE FUNCTION public.validate_counter_speech_review() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.action <> 'reply' THEN NEW.draft_reply=NULL; NEW.reply_strategy=NULL; NEW.final_reply=NULL; END IF;
 IF NEW.category='incitement' OR NEW.category='genocide_support' THEN NEW.action='escalate'; NEW.draft_reply=NULL; NEW.reply_strategy=NULL; NEW.final_reply=NULL; END IF;
 IF TG_OP='UPDATE' AND auth.uid() IS NOT NULL THEN
  IF ROW(NEW.post_id,NEW.language,NEW.is_hate_speech,NEW.category,NEW.target_group,NEW.severity,NEW.context_note,NEW.action,NEW.action_reason,NEW.reply_strategy,NEW.draft_reply) IS DISTINCT FROM ROW(OLD.post_id,OLD.language,OLD.is_hate_speech,OLD.category,OLD.target_group,OLD.severity,OLD.context_note,OLD.action,OLD.action_reason,OLD.reply_strategy,OLD.draft_reply) THEN RAISE EXCEPTION 'Analysis evidence cannot be edited'; END IF;
  NEW.reviewed_by=auth.uid(); NEW.reviewed_at=now();
 END IF;
 IF NEW.status='approved' AND (NEW.action<>'reply' OR NEW.reviewed_by IS NULL OR length(trim(coalesce(NEW.final_reply,'')))=0) THEN RAISE EXCEPTION 'A reply requires human approval and final text'; END IF;
 IF NEW.status='rejected' AND length(trim(coalesce(NEW.reviewer_note,'')))=0 THEN RAISE EXCEPTION 'A rejection requires a reviewer note'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER counter_speech_review_validation BEFORE INSERT OR UPDATE ON public.analyses FOR EACH ROW EXECUTE FUNCTION public.validate_counter_speech_review();
COMMENT ON TABLE public.library_entries IS 'Historical confirmed evidence; Counter-Speech Desk library reads hate-speech analyses.';