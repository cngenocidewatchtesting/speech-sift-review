import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ReferenceList } from "@/components/ReferenceList";
import type { CounterRow } from "@/lib/counter-data";

const SOURCE_NAMES: Record<string, string> = { hatexplain: "HateXplain word list", refined_ngram: "Refined n-gram dictionary", ngram: "Refined n-gram dictionary" };

/** Explains why a post was collected and placed in its queue: trigger words, their list, and the AI basis. */
export function TriggerReference({ row }: { row: CounterRow }) {
  const phrases = row.posts?.matched_phrases ?? [];
  const q = useQuery({ queryKey: ["trigger-sources", phrases], enabled: phrases.length > 0, queryFn: async () => {
    const r = await supabase.from("watchlist").select("phrase,source").in("phrase", phrases);
    if (r.error) throw r.error; return r.data;
  } });
  const sourceOf = (p: string) => { const s = q.data?.find(w => w.phrase === p)?.source; return s ? SOURCE_NAMES[s] ?? s : "Custom watchlist"; };
  return <details className="text-sm" open><summary className="cursor-pointer font-semibold text-muted-foreground">Why this post is here</summary>
    <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-l-2 border-primary/40 pl-3">
      <dt className="text-muted-foreground">Caught by</dt><dd>{phrases.length ? phrases.map(p => <span key={p} className="mr-2 inline-block">“{p}” <span className="text-xs text-muted-foreground">({sourceOf(p)})</span></span>) : row.posts?.platform === "manual" || !row.posts?.post_url ? "Pasted in manually" : "No search word recorded"}</dd>
      <dt className="text-muted-foreground">Collected from</dt><dd className="capitalize">{row.posts?.platform ?? "—"} · {row.posts?.parent_text ? "reply" : "original post"}</dd>
      <dt className="text-muted-foreground">Placed in</dt><dd>{row.action} — {row.category.replaceAll("_", " ")}, severity {row.severity}/5{row.target_group ? `, targeting ${row.target_group}` : ""}</dd>
    </dl>
    <div className="mt-3 border-l-2 border-primary/40 pl-3"><ReferenceList ids={row.reference_ids} text={row.posts?.text ?? ""} /></div>
  </details>;
}
