import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CounterReview } from "@/components/CounterReview";
import { counterQuery, incomingQuery } from "@/lib/counter-data";
import { analyzeCounterSpeech } from "@/lib/counter-speech.functions";
import { pageMeta } from "@/lib/page-meta";
import { Sparkles, ExternalLink } from "lucide-react";
export const Route = createFileRoute("/_authenticated/queue")({ head: () => pageMeta("Review queue", "Approve, edit or reject AI-written replies and review escalated posts."), loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(counterQuery), context.queryClient.ensureQueryData(incomingQuery)]); }, component: Queue });
function Queue() {
 const tabs = [["reply", "Replies"], ["escalate", "Escalate"], ["skip", "Skipped"], ["approved", "Approved"], ["incoming", "Incoming"]] as const;
 const { data } = useSuspenseQuery(counterQuery); const { data: incoming } = useSuspenseQuery(incomingQuery);
 const [tab, setTab] = useState("reply"); const [busy, setBusy] = useState<string | null>(null); const analyze = useServerFn(analyzeCounterSpeech); const qc = useQueryClient();
 const rows = data.filter(r => tab === "approved" ? r.status === "approved" : r.status === "pending" && r.action === tab);
 async function run(id: string) { setBusy(id); try { await analyze({ data: { postId: id, source: "manual" } }); await Promise.all([qc.invalidateQueries({ queryKey: ["counter-analyses"] }), qc.invalidateQueries({ queryKey: ["counter-incoming"] })]); setTab("reply"); } catch(e) { toast.error(e instanceof Error ? e.message : "Analysis failed"); } finally { setBusy(null); } }
 return <div><h1 className="mb-5 text-3xl">Review queue</h1><div className="mb-5 flex flex-wrap gap-2">{[["reply", "Replies"], ["escalate", "Escalate"], ["skip", "Skipped"], ["approved", "Approved"], ["incoming", "Incoming"]].map(([value, title]) => <Button key={value} variant={tab === value ? "secondary" : "ghost"} className={value === "escalate" ? "text-destructive" : ""} onClick={() => setTab(value)}>{title} ({value === "incoming" ? incoming.length : data.filter(r => value === "approved" ? r.status === "approved" : r.status === "pending" && r.action === value).length})</Button>)}</div>{tab === "incoming" ? <div>{incoming.map(p => <article key={p.id} className="space-y-3 border-t py-5"><div className="text-sm text-muted-foreground">{p.platform} · {p.language || "Unknown language"}</div><p className="line-clamp-4 break-words whitespace-pre-wrap">{p.text}</p><div className="flex flex-wrap gap-4">{p.post_url && <a className="inline-flex items-center gap-2 text-sm text-primary underline" href={p.post_url} target="_blank" rel="noreferrer"><ExternalLink className="size-4" />Original post</a>}<Button disabled={!!busy} onClick={() => run(p.id)}><Sparkles className="size-4" />{busy === p.id ? "Analyzing…" : "Analyze"}</Button></div>{p.classification_error && <p className="text-sm text-destructive">{p.classification_error}</p>}</article>)}{!incoming.length && <p className="text-muted-foreground">No incoming posts.</p>}</div> : <div>{rows.map(r => <CounterReview key={r.id} row={r} />)}{!rows.length && <p className="py-8 text-muted-foreground">No {tab === "reply" ? "replies awaiting approval" : tab === "escalate" ? "escalated posts" : tab === "approved" ? "approved replies" : "skipped posts"}.</p>}</div>}</div>;
}
