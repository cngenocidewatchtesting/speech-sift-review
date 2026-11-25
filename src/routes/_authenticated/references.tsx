import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { pageMeta } from "@/lib/page-meta";

const LABELS = ["all", "hatespeech", "offensive", "normal", "undecided"] as const;
const TARGETS = ["African", "Arab", "Asian", "Caucasian", "Hispanic", "Indian", "Jewish", "Islam", "Christian", "Refugee", "Homosexual", "Women", "Men", "Disability", "Economic", "Other"];
const PAGE = 50;
type S = { label: (typeof LABELS)[number]; target: string; q: string; page: number };

const refsQuery = (s: S) => queryOptions({ queryKey: ["reference-browse", s], queryFn: async () => {
  let r = supabase.from("reference_posts").select("id,text,majority_label,targets,label_votes", { count: "exact" }).order("id").range(s.page * PAGE, s.page * PAGE + PAGE - 1);
  if (s.label !== "all") r = r.eq("majority_label", s.label);
  if (s.target) r = r.contains("targets", [s.target]);
  if (s.q) r = r.ilike("text", `%${s.q.replace(/[%_]/g, "")}%`);
  const { data, error, count } = await r; if (error) throw error; return { rows: data, count: count ?? 0 };
} });

export const Route = createFileRoute("/_authenticated/references")({
  validateSearch: (x: Record<string, unknown>): S => ({ label: LABELS.includes(x["label"] as S["label"]) ? (x["label"] as S["label"]) : "all", target: TARGETS.includes(String(x["target"])) ? String(x["target"]) : "", q: typeof x["q"] === "string" ? x["q"].slice(0, 100) : "", page: Math.max(0, Number(x["page"]) || 0) }),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(refsQuery(deps)),
  head: () => pageMeta("Reference posts", "Browse the human-labelled HateXplain and Measuring Hate Speech posts Claude compares against."),
  errorComponent: ({ error }) => <p role="alert" className="text-destructive">{(error as Error).message}</p>,
  notFoundComponent: () => <p>Not found.</p>,
  component: References,
});

function References() {
  const s = Route.useSearch(); const nav = useNavigate({ from: "/references" });
  const { data } = useSuspenseQuery(refsQuery(s));
  const [q, setQ] = useState(s.q);
  const set = (p: Partial<S>) => nav({ search: (prev: S) => ({ ...prev, page: 0, ...p }) });
  const pages = Math.ceil(data.count / PAGE);
  const sel = "h-9 rounded-md border border-input bg-card px-2 text-sm";
  return <div className="space-y-6">
    <div><h1 className="text-3xl">Reference posts</h1><p className="text-sm text-muted-foreground">HateXplain (Mathew et al., 2021, CC BY 4.0) and Measuring Hate Speech (Kennedy et al., 2020, CC BY 4.0, scores averaged across annotators). Claude compares every new post with the 5 most similar ones here. <Link to="/about" className="text-primary underline">About</Link></p></div>
    <div className="flex flex-wrap items-end gap-3 border-y py-4">
      <label className="space-y-1 text-sm"><span className="block">Human verdict</span><select className={sel} value={s.label} onChange={(e) => set({ label: e.target.value as S["label"] })}>{LABELS.map((l) => <option key={l} value={l}>{l === "all" ? "All" : l}</option>)}</select></label>
      <label className="space-y-1 text-sm"><span className="block">Group targeted</span><select className={sel} value={s.target} onChange={(e) => set({ target: e.target.value })}><option value="">Any</option>{TARGETS.map((t) => <option key={t}>{t}</option>)}</select></label>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); set({ q: q.trim() }); }}><Input aria-label="Search text" placeholder="Search text" value={q} onChange={(e) => setQ(e.target.value)} /><Button type="submit" variant="outline">Search</Button></form>
      <span className="ml-auto text-sm text-muted-foreground">{data.count.toLocaleString()} posts</span>
    </div>
    <ul className="divide-y border">{data.rows.map((r) => <li key={r.id} className="space-y-1 p-3 text-sm"><p className="font-semibold">Human verdict: {r.majority_label}{r.targets.length ? ` · targets: ${r.targets.join(", ")}` : ""} <span className="font-normal text-muted-foreground">· votes {Object.entries(r.label_votes as Record<string, number>).map(([k, v]) => `${k} ${v}`).join(", ")}</span></p><p className="break-words">{r.text}</p></li>)}</ul>
    {!data.rows.length && <p className="py-10 text-center text-muted-foreground">No posts match.</p>}
    {pages > 1 && <div className="flex items-center gap-3"><Button variant="outline" size="sm" disabled={s.page === 0} onClick={() => nav({ search: (p: S) => ({ ...p, page: s.page - 1 }) })}>Previous</Button><span className="text-sm">Page {s.page + 1} of {pages}</span><Button variant="outline" size="sm" disabled={s.page + 1 >= pages} onClick={() => nav({ search: (p: S) => ({ ...p, page: s.page + 1 }) })}>Next</Button></div>}
  </div>;
}
