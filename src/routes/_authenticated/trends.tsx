import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { pageMeta } from "@/lib/page-meta";
import { buildTrend, INCITEMENT, regionFor } from "@/lib/trends";

const trendsQuery = queryOptions({ queryKey: ["trends"], queryFn: async () => {
  const { data, error } = await supabase.from("analyses").select("created_at, category, target_group, language").eq("is_hate_speech", true).order("created_at");
  if (error) throw error;
  return data;
} });

export const Route = createFileRoute("/_authenticated/trends")({
  head: () => pageMeta("Trends", "How hate speech and genocide incitement change over time, by targeted group and region."),
  loader: ({ context }) => context.queryClient.ensureQueryData(trendsQuery),
  errorComponent: ({ error }) => <p role="alert">{error instanceof Error ? error.message : String(error)}</p>,
  notFoundComponent: () => <p>Not found.</p>,
  component: Trends,
});

function Trends() {
  const { data } = useSuspenseQuery(trendsQuery);
  const [region, setRegion] = useState("all");
  const [kind, setKind] = useState<"all" | "incitement">("all");
  const regions = [...new Set(data.map((r) => regionFor(r.language)))].sort();
  const rows = data.filter((r) => (region === "all" || regionFor(r.language) === region) && (kind === "all" || INCITEMENT.has(r.category)));
  const { weeks, groups } = buildTrend(rows);
  const max = Math.max(1, ...groups.flatMap((g) => Object.values(g.byWeek)));
  const regionCounts = regions.map((r) => ({ r, n: data.filter((d) => regionFor(d.language) === r).length }));
  const sel = "rounded-md border bg-background px-3 py-1.5 text-sm";
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl">Trends</h1>
        <p className="mt-1 text-sm text-muted-foreground">Posts flagged as hate speech per week, by targeted group. Region is inferred from the post's language, since posts carry no location.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <select className={sel} value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Region">
          <option value="all">All regions</option>
          {regions.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className={sel} value={kind} onChange={(e) => setKind(e.target.value as "all" | "incitement")} aria-label="Type">
          <option value="all">All hate speech</option>
          <option value="incitement">Genocide incitement / support only</option>
        </select>
        <span className="self-center text-sm text-muted-foreground">{rows.length} flagged posts</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {regionCounts.map(({ r, n }) => <span key={r} className="rounded-full border px-3 py-1 text-xs">{r}: {n}</span>)}
      </div>
      {groups.length === 0 ? <p className="text-muted-foreground">No flagged posts for this selection yet.</p> : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left">
              <th className="p-3">Targeted group</th><th className="p-3 text-right">Total</th><th className="p-3 text-right">Incitement</th>
              {weeks.map((w) => <th key={w} className="p-3 text-center font-normal text-muted-foreground">Week of {w.slice(5)}</th>)}
              <th className="p-3">Change</th>
            </tr></thead>
            <tbody>
              {groups.map((g) => {
                const last = g.byWeek[weeks[weeks.length - 1] ?? ""] ?? 0, prev = g.byWeek[weeks[weeks.length - 2] ?? ""] ?? 0;
                const diff = last - prev;
                return (
                  <tr key={g.group} className="border-t">
                    <td className="p-3 font-medium">{g.group}</td>
                    <td className="p-3 text-right">{g.total}</td>
                    <td className="p-3 text-right">{g.incitement}</td>
                    {weeks.map((w) => { const n = g.byWeek[w] ?? 0; return (
                      <td key={w} className="p-3 text-center">
                        <div className="mx-auto h-6 w-10 rounded bg-primary" style={{ opacity: n ? 0.15 + 0.85 * (n / max) : 0.04 }} title={`${n} posts`} />
                        <span className="text-xs text-muted-foreground">{n}</span>
                      </td>); })}
                    <td className="p-3 whitespace-nowrap">{weeks.length < 2 ? "—" : diff > 0 ? `▲ +${diff}` : diff < 0 ? `▼ ${diff}` : "no change"}</td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Counts are AI-flagged candidates for review, not legal determinations. "Change" compares the latest week with the one before.</p>
    </div>
  );
}
