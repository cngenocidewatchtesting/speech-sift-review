import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { pageMeta } from "@/lib/page-meta";
import { buildTrend, collectedPeriodChange, formatChange, INCITEMENT, normalizeGroup, periodChange, regionFor, type Period } from "@/lib/trends";
const PERIODS: Period[] = ["week", "month", "year"];

async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error(typeof error === "object" && "message" in error ? String(error.message) : "Could not load Trends.");
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}
// All-time history: every analysed post and every collected post, no 24h window.
const trendsQuery = queryOptions({ queryKey: ["trends", "aggregated"], queryFn: async () => {
  const [flagged, collected] = await Promise.all([
    fetchAll((a, b) => supabase.from("analyses").select("created_at, category, target_group, language").eq("is_hate_speech", true).order("created_at").range(a, b)),
    fetchAll((a, b) => supabase.rpc("collected_trend_counts").range(a, b)),
  ]);
  return { flagged, collected };
} });

export const Route = createFileRoute("/_authenticated/trends")({
  head: () => pageMeta("Trends", "How hate speech and genocide incitement change over time, by targeted group and region."),
  loader: ({ context }) => context.queryClient.ensureQueryData(trendsQuery),
  errorComponent: ({ error }) => <p role="alert">{error instanceof Error ? error.message : String(error)}</p>,
  notFoundComponent: () => <p>Not found.</p>,
  component: Trends,
});

function Trends() {
  const { data: { flagged: data, collected } } = useSuspenseQuery(trendsQuery);
  const [region, setRegion] = useState("all");
  const [kind, setKind] = useState<"all" | "incitement">("all");
  const regions = [...new Set([...data, ...collected].map((r) => regionFor(r.language)))].sort();
  const collectedTotal = collected.reduce((sum, row) => sum + row.total, 0);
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
        <span className="self-center text-sm text-muted-foreground">{rows.length} flagged · {collectedTotal} collected all time</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {PERIODS.map((p) => {
          const c = periodChange(rows.map((r) => r.created_at), p);
          const all = collectedPeriodChange(collected, p, region);
          return (
            <div key={p} className="rounded-lg border bg-card p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Last {p} vs previous {p}</p>
              <p className="mt-1 text-2xl font-semibold">{formatChange(c)}</p>
              <p className="text-xs text-muted-foreground">Flagged: {c.current} (before: {c.previous}) · Collected: {all.current} ({formatChange(all)})</p>
            </div>);
        })}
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
              {PERIODS.map((p) => <th key={p} className="p-3 whitespace-nowrap">{p.charAt(0).toUpperCase() + p.slice(1)} change</th>)}
            </tr></thead>
            <tbody>
              {groups.map((g) => {
                const dates = rows.filter((r) => normalizeGroup(r.target_group) === g.group).map((r) => r.created_at);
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
                    {PERIODS.map((p) => <td key={p} className="p-3 whitespace-nowrap">{formatChange(periodChange(dates, p))}</td>)}
                  </tr>);
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Counts are AI-flagged candidates for review, not legal determinations. All posts ever collected or analysed are kept here, not just the last 24 hours. Changes compare the last 7 / 30 / 365 days with the period before; "no data yet" until a full earlier period exists.</p>
    </div>
  );
}
