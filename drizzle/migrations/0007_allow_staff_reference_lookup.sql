CREATE OR REPLACE FUNCTION public.similar_reference_posts(q text, k integer DEFAULT 5)
 RETURNS TABLE(id text, text text, majority_label text, targets text[], rationale_tokens text[], similarity real)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'extensions'
AS $function$
  SELECT r.id, r.text, r.majority_label, r.targets, r.rationale_tokens, extensions.similarity(r.text, q)
  FROM public.reference_posts r
  WHERE auth.uid() IS NULL OR public.is_staff(auth.uid())
  ORDER BY r.text OPERATOR(extensions.<->) q
  LIMIT least(greatest(k, 1), 10)
$function$;
GRANT EXECUTE ON FUNCTION public.similar_reference_posts(text, integer) TO authenticated, service_role;