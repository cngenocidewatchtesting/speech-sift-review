import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const DATASET_NAMES: Record<string, string> = { hatexplain: "HateXplain", measuring_hate_speech: "Measuring Hate Speech" };

/** Collapsible list of the reference posts Claude compared this post against. */
export function ReferenceList({ ids }: { ids: string[] | null }) {
  const q = useQuery({ queryKey: ["references", ids], enabled: !!ids?.length, queryFn: async () => {
    const r = await supabase.from("reference_posts").select("id,source,text,majority_label,targets").in("id", ids!);
    if (r.error) throw r.error; return r.data;
  } });
  if (!ids?.length) return null;
  return <details className="text-sm"><summary className="cursor-pointer text-muted-foreground">Compared with {ids.length} similar reference posts</summary>
    <ul className="mt-2 space-y-2">{q.data?.map((r) => <li key={r.id} className="border-l-2 border-border pl-2"><span className="font-semibold"><span className="border border-primary/40 bg-primary/5 px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-primary">{DATASET_NAMES[r.source] ?? r.source}</span>{" "}Human verdict: {r.majority_label}{r.targets.length ? ` · ${r.targets.join(", ")}` : ""}</span><p className="break-words text-muted-foreground">{r.text}</p></li>)}</ul>
  </details>;
}
