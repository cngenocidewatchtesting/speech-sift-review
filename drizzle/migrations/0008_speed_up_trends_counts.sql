CREATE INDEX IF NOT EXISTS posts_collected_at_idx ON public.posts (collected_at) INCLUDE (language);

CREATE OR REPLACE FUNCTION public.collected_trend_counts()
RETURNS TABLE(language text, total bigint, week_current bigint, week_previous bigint, month_current bigint, month_previous bigint, year_current bigint, year_previous bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_staff(auth.uid()) THEN
    RAISE EXCEPTION 'Staff access required' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT p.language, count(*),
    count(*) FILTER (WHERE p.collected_at > now() - interval '7 days' AND p.collected_at <= now()),
    count(*) FILTER (WHERE p.collected_at > now() - interval '14 days' AND p.collected_at <= now() - interval '7 days'),
    count(*) FILTER (WHERE p.collected_at > now() - interval '30 days' AND p.collected_at <= now()),
    count(*) FILTER (WHERE p.collected_at > now() - interval '60 days' AND p.collected_at <= now() - interval '30 days'),
    count(*) FILTER (WHERE p.collected_at > now() - interval '365 days' AND p.collected_at <= now()),
    count(*) FILTER (WHERE p.collected_at > now() - interval '730 days' AND p.collected_at <= now() - interval '365 days')
  FROM public.posts p GROUP BY p.language;
END;
$$;
REVOKE ALL ON FUNCTION public.collected_trend_counts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.collected_trend_counts() TO authenticated;