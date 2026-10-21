import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { monitorLabel } from "@/lib/monitoring";
import { agreementBy, countBy } from "@/lib/stats";

const statsQuery = queryOptions({
  queryKey: ["stats"],
  queryFn: async () => {
    const { data, error } = await supabase.from("reviews").select("*, posts(language, platform, ai_classifications(category, label, target_group, created_at))");
    if (error) throw error;
    return data.flatMap((r) => {
      const ai = [...(r.posts?.ai_classifications ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
      if (!ai) return [];
      return [{
        decision: r.decision,
        finalCategory: r.final_category,
        aiCategory: ai.category,
        aiLabel: ai.label,
        finalLabel: r.final_label,
        target: r.final_target_group ?? ai.target_group ?? "",
        language: r.posts?.language ?? "",
        platform: r.posts?.platform ?? "",
      }];
    });
  },
});

export const Route = createFileRoute("/_authenticated/stats")({
  head: () => pageMeta("Stats", "Review category counts and agreement between Claude and human reviewers."),
  loader: ({ context }) => context.queryClient.ensureQueryData(statsQuery),
  component: Stats,
});

function Bars({ title, rows }: { title: string; rows: { key: string; n: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <div className="rounded-lg border bg-card p-5">
      <h2 className="mb-3 text-lg">{title}</h2>
      {rows.map((r) => (
        <div key={r.key} className="mb-2 text-sm">
          <div className="flex justify-between"><span>{r.key}</span><span className="text-muted-foreground">{r.n}</span></div>
          <div className="h-1.5 rounded bg-muted"><div className="h-1.5 rounded bg-chart-1" style={{ width: `${(r.n / max) * 100}%` }} /></div>
        </div>
      ))}
      {!rows.length && <p className="text-sm text-muted-foreground">No data yet.</p>}
    </div>
  );
}

function Agreement({ title, rows }: { title: string; rows: ReturnType<typeof agreementBy> }) {
  return (
    <div className="rounded-lg border bg-card p-5">
      <h2 className="mb-3 text-lg">{title}</h2>
      <table className="w-full text-sm">
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t">
              <td className="py-2">{r.key}</td>
              <td className="py-2 text-right">{Math.round(r.rate * 100)}%</td>
              <td className="py-2 text-right text-muted-foreground">{r.agree}/{r.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="text-sm text-muted-foreground">No decided reviews yet.</p>}
    </div>
  );
}

function Stats() {
  const { data } = useSuspenseQuery(statsQuery);
  const confirmed = data.filter((d) => d.decision === "confirm");
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl">Stats</h1>
        <p className="mt-1 text-sm text-muted-foreground">{data.length} reviews · {confirmed.length} confirmed</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Bars title="Confirmed by category" rows={countBy(confirmed, (d) => monitorLabel(d.finalLabel, d.finalCategory))} />
        <Bars title="Confirmed by language" rows={countBy(confirmed, (d) => d.language)} />
        <Bars title="Confirmed by platform" rows={countBy(confirmed, (d) => d.platform)} />
      </div>
      <div>
        <h2 className="mb-1 text-xl">AI vs reviewer agreement</h2>
        <p className="mb-3 text-sm text-muted-foreground">Lowest agreement first — where the classifier is least reliable. "Unsure" reviews are excluded.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <Agreement title="By language" rows={agreementBy(data, (d) => d.language)} />
          <Agreement title="By target group" rows={agreementBy(data, (d) => d.target)} />
        </div>
      </div>
    </div>
  );
}
