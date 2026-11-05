import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Collapsible list of the HateXplain posts Claude compared this post against. */
export function ReferenceList({ ids }: { ids: string[] | null }) {
  const q = useQuery({ queryKey: ["references", ids], enabled: !!ids?.length, queryFn: async () => {
    const r = await supabase.from("reference_posts").select("id,text,majority_label,targets").in("id", ids!);
    if (r.error) throw r.error; return r.data;
  } });
  if (!ids?.length) return null;
  return <details className="text-sm"><summary className="cursor-pointer text-muted-foreground">Compared with {ids.length} similar HateXplain posts</summary>
    <ul className="mt-2 space-y-2">{q.data?.map((r) => <li key={r.id} className="border-l-2 border-border pl-2"><span className="font-semibold">Human verdict: {r.majority_label}{r.targets.length ? ` · ${r.targets.join(", ")}` : ""}</span><p className="break-words text-muted-foreground">{r.text}</p></li>)}</ul>
  </details>;
}
