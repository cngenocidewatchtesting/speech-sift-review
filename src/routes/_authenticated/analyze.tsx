import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CounterReview } from "@/components/CounterReview";
import { analyzeCounterSpeech } from "@/lib/counter-speech.functions";
import type { CounterRow } from "@/lib/counter-data";
import { pageMeta } from "@/lib/page-meta";
import { Sparkles } from "lucide-react";
export const Route = createFileRoute("/_authenticated/analyze")({ head: () => pageMeta("Analyze", "Analyze a pasted post and draft human-reviewed counter-speech."), component: Analyze });
function Analyze() {
  const [text, setText] = useState(""); const [context, setContext] = useState(""); const [url, setUrl] = useState(""); const [source, setSource] = useState<"manual" | "bluesky" | "reddit" | "mastodon">("manual");
  const [row, setRow] = useState<CounterRow | null>(null); const [busy, setBusy] = useState(false);
  const analyze = useServerFn(analyzeCounterSpeech); const qc = useQueryClient();
  async function submit(e: React.FormEvent) { e.preventDefault(); setBusy(true); setRow(null); try { const r = await analyze({ data: { text, context, source, url } }); setRow(r); await qc.invalidateQueries({ queryKey: ["counter-analyses"] }); } catch(e) { toast.error(e instanceof Error ? e.message : "Analysis failed"); } finally { setBusy(false); } }
  return <div className="space-y-6"><h1 className="text-3xl">Analyze a post</h1><form onSubmit={submit} className="max-w-3xl space-y-4"><Label htmlFor="post-text">Post</Label><Textarea id="post-text" rows={6} required maxLength={20000} value={text} onChange={e => setText(e.target.value)} /><Label htmlFor="thread-context">Thread context (optional)</Label><Textarea id="thread-context" rows={3} maxLength={20000} value={context} onChange={e => setContext(e.target.value)} /><div className="grid gap-4 sm:grid-cols-[160px_1fr]"><div className="space-y-2"><Label htmlFor="source">Source</Label><select id="source" value={source} onChange={e => setSource(e.target.value as typeof source)} className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm">{["manual", "bluesky", "reddit", "mastodon"].map(p => <option key={p}>{p}</option>)}</select></div><div className="space-y-2"><Label htmlFor="source-url">Original post link (optional)</Label><Input id="source-url" type="url" maxLength={2048} value={url} onChange={e => setUrl(e.target.value)} /></div></div><Button disabled={busy || !text.trim()}><Sparkles className="size-4" />{busy ? "Analyzing…" : "Analyze"}</Button></form>{row && <CounterReview key={row.id} row={row} />}</div>;
}