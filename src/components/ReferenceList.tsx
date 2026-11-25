import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const DATASET_NAMES: Record<string, string> = { hatexplain: "HateXplain", measuring_hate_speech: "Measuring Hate Speech" };

/** Post-data grounds: the human-labelled research posts this post was judged against. Looks them up when none were saved. */
export function ReferenceList({ ids, text }: { ids: string[] | null; text: string }) {
  const q = useQuery({ queryKey: ["references", ids, ids?.length ? "" : text], enabled: !!ids?.length || !!text, queryFn: async () => {
    let use = ids ?? [];
    if (!use.length) { const s = await supabase.rpc("similar_reference_posts", { q: text.slice(0, 2000), k: 5 }); if (s.error) throw s.error; use = s.data.map(r => r.id); }
    if (!use.length) return [];
    const r = await supabase.from("reference_posts").select("id,source,text,majority_label,targets").in("id", use);
    if (r.error) throw r.error; return r.data;
  } });
  return <div className="space-y-2">
    <p className="font-semibold">Post-data grounds {q.data && `(${q.data.length})`}</p>
    {q.isLoading && <p className="text-muted-foreground">Looking up matching research posts…</p>}
    {q.isError && <p className="text-destructive">Could not load Post-data grounds.</p>}
    {q.data && !q.data.length && <p className="text-muted-foreground">No matching research posts.</p>}
    <ul className="space-y-2">{q.data?.map((r) => <li key={r.id} className="border-l-2 border-border pl-2"><span className="font-semibold"><span className="border border-primary/40 bg-primary/5 px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-primary">{DATASET_NAMES[r.source] ?? r.source}</span>{" "}Human verdict: {r.majority_label}{r.targets.length ? ` · ${r.targets.join(", ")}` : ""}</span><p className="break-words text-muted-foreground">{r.text}</p></li>)}</ul>
  </div>;
}
