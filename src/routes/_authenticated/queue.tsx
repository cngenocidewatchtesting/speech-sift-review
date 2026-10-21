import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { BREAK_EVERY } from "@/lib/labels";
import { MONITOR_LABELS, MONITOR_LABEL, legacyCategory, monitorLabel, type MonitorLabel } from "@/lib/monitoring";
import { pageMeta } from "@/lib/page-meta";
import { z } from "zod";

const queueQuery = queryOptions({
  queryKey: ["queue"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("posts")
      .select("*, ai_classifications(*), reviews(id)");
    if (error) throw error;
    return data
      .flatMap((p) => {
        const ai = [...p.ai_classifications].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
        return ai && (p.status === "classified" || p.status === "escalated") ? [{ ...p, ai }] : [];
      })
      .sort((a, b) => (b.ai.severity ?? 0) - (a.ai.severity ?? 0) || Number(b.ai.confidence ?? 0) - Number(a.ai.confidence ?? 0));
  },
});

export const Route = createFileRoute("/_authenticated/queue")({
  head: () => pageMeta("Review queue", "Review classified posts, matched phrases, context, and Claude’s rationale."),
  loader: ({ context }) => context.queryClient.ensureQueryData(queueQuery),
  component: Queue,
});

function Queue() {
  const { data } = useSuspenseQuery(queueQuery);
  const qc = useQueryClient();
  const [view, setView] = useState<"classified" | "escalated">("classified");
  const [platform, setPlatform] = useState("");
  const waiting = data.filter(p => p.status === view && (!platform || p.platform === platform));
  const item = waiting[0];
  const [count, setCount] = useState(0);
  const [onBreak, setOnBreak] = useState(false);
  const [label, setLabel] = useState<MonitorLabel>("hate_speech");
  const [target, setTarget] = useState("");
  const [sev, setSev] = useState(1);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!item) return;
    setLabel(MONITOR_LABELS.includes(item.ai.label as MonitorLabel) ? item.ai.label as MonitorLabel : "hate_speech");
    setTarget(item.ai.target_group ?? "");
    setSev(item.ai.severity ?? 1);
    setNotes("");
  }, [item?.id]);

  const submit = useMutation({
    mutationFn: async (decision: "confirm" | "reject" | "unsure") => {
      if (!item) throw new Error("No post selected");
      const valid = z.object({ notes: z.string().trim().min(1).max(4000), target: z.string().trim().max(200), label: z.enum(MONITOR_LABELS), sev: z.number().int().min(1).max(4) }).parse({ notes, target, label, sev });
      if (decision === "confirm" && label === "not_violating") throw new Error("Choose a violating category to confirm");
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Sign in to review");
      const { error } = await supabase.from("reviews").insert({
        post_id: item.id,
        reviewer_id: u.user.id,
        decision,
        final_category: decision === "confirm" ? legacyCategory(valid.label) : null,
        final_label: decision === "confirm" ? valid.label : null,
        final_target_group: decision === "confirm" ? target || null : null,
        final_severity: decision === "confirm" ? sev : null,
        notes: valid.notes,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      const n = count + 1;
      setCount(n);
      if (n % BREAK_EVERY === 0) setOnBreak(true);
      qc.invalidateQueries({ queryKey: ["queue"] });
      qc.invalidateQueries({ queryKey: ["library"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (onBreak)
    return (
      <div className="mx-auto max-w-lg rounded-lg border bg-card p-10 text-center">
        <h1 className="text-2xl">Time for a short break</h1>
        <p className="mt-3 text-muted-foreground">
          You've reviewed {count} items this session. This content can be distressing — step away, stretch, get some water.
        </p>
        <Button className="mt-6" variant="secondary" onClick={() => setOnBreak(false)}>I'm ready to continue</Button>
      </div>
    );

  const tabs = <div className="mb-5 flex flex-wrap gap-2">{(["classified", "escalated"] as const).map(v => <Button key={v} variant={view === v ? "secondary" : "ghost"} onClick={() => setView(v)}>{v === "classified" ? "Classified" : "Escalated"} ({data.filter(p => p.status === v).length})</Button>)}<select aria-label="Queue platform" className="h-9 rounded-md border border-input bg-card px-2 text-sm" value={platform} onChange={e => setPlatform(e.target.value)}><option value="">All platforms</option>{[...new Set(data.map(p => p.platform))].map(p => <option key={p}>{p}</option>)}</select></div>;
  if (!item) return <div><h1 className="mb-5 text-3xl">Review queue</h1>{tabs}<p className="text-muted-foreground">No {view} posts waiting.</p></div>;

  const canSubmit = notes.trim().length > 0 && !submit.isPending;

  return (
    <div>
      <div className="mb-6 flex items-baseline justify-between">
        <h1 className="text-3xl">Review queue</h1>
        <span className="text-sm text-muted-foreground">{waiting.length} waiting · {count} reviewed this session</span>
      </div>
      {tabs}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 border-t py-6">
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="rounded bg-muted px-2 py-0.5">{item.platform}</span>
            <span className="rounded bg-muted px-2 py-0.5">{item.language ?? "?"}</span>
            {item.posted_at && <span>{new Date(item.posted_at).toLocaleString()}</span>}
          </div>
          <div className="text-sm"><span className="text-muted-foreground">Matched phrases: </span>{item.matched_phrases.length ? item.matched_phrases.join(" · ") : "None recorded"}</div>
          {item.parent_text && (
            <div className="border-l-2 border-border pl-3 text-sm text-muted-foreground">
              <div className="mb-1 text-xs uppercase tracking-wide">Thread context</div>
              {item.parent_text}
            </div>
          )}
          <p className="whitespace-pre-wrap text-base leading-relaxed">{item.text}</p>
          <div className="flex gap-4 text-sm">
            <a className="text-primary underline" href={item.post_url} target="_blank" rel="noreferrer">Original post</a>
            {item.archive_url && <a className="text-primary underline" href={item.archive_url} target="_blank" rel="noreferrer">Archive</a>}
          </div>
        </section>
        <section className="space-y-4 border-t py-6">
          <div className="rounded-md bg-muted p-4 text-sm">
            <div className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">AI label · {item.ai.model}</div>
            <div className="font-medium">{monitorLabel(item.ai.label, item.ai.category)}</div>
            <div className="text-muted-foreground">
              Target: {item.ai.target_group ?? "—"} · Confidence {Math.round(Number(item.ai.confidence) * 100)}%{item.ai.model !== "anthropic/claude-sonnet-5" && ` · Severity ${item.ai.severity} · Context: ${item.ai.context_type}`}
            </div>
            {item.ai.is_counter_speech_or_reporting && <p className="mt-2 font-medium">Counter-speech, quotation, satire or reporting</p>}
            <p className="mt-2">{item.ai.rationale}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>Category</Label>
              <select className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm" aria-label="Category" value={label} onChange={(e) => setLabel(e.target.value as MonitorLabel)}>
                {MONITOR_LABELS.map((c) => <option key={c} value={c}>{MONITOR_LABEL[c]}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Target group</Label>
              <Input maxLength={200} value={target} onChange={(e) => setTarget(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Severity</Label>
              <select className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm" value={sev} onChange={(e) => setSev(Number(e.target.value))}>
                {[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="notes">Review rationale <span className="text-muted-foreground">(required)</span></Label>
            <Textarea id="notes" maxLength={4000} rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Why did you reach this decision?" />
          </div>
          <div className="flex gap-2">
            <Button disabled={!canSubmit || label === "not_violating"} onClick={() => submit.mutate("confirm")}>Confirm</Button>
            <Button disabled={!canSubmit} variant="secondary" onClick={() => submit.mutate("reject")}>Reject</Button>
            <Button disabled={!canSubmit} variant="outline" onClick={() => submit.mutate("unsure")}>Escalate</Button>
          </div>
          <p className="text-xs text-muted-foreground">Category, target and severity are saved only when confirming.</p>
        </section>
      </div>
    </div>
  );
}
