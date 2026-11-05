import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { CounterRow } from "@/lib/counter-data";
import { PostContext } from "@/components/PostContext";
import { ReferenceList } from "@/components/ReferenceList";
import { ExternalLink, Check, X, Copy } from "lucide-react";

export function CounterReview({ row }: { row: CounterRow }) {
  const [reply, setReply] = useState(row.final_reply ?? row.draft_reply ?? "");
  const [note, setNote] = useState(row.reviewer_note ?? "");
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  async function review(status: "approved" | "rejected") {
    setBusy(true);
    const result = await supabase.from("analyses").update({ status, final_reply: status === "approved" ? reply.trim() : null, reviewer_note: note.trim() || null }).eq("id", row.id).eq("status", "pending").select("id");
    setBusy(false);
    if (result.error) return void toast.error(result.error.message);
    if (!result.data.length) return void toast.error("This item has already been reviewed");
    await qc.invalidateQueries({ queryKey: ["counter-analyses"] });
    toast.success(status === "approved" ? "Reply approved — not posted" : "Review rejected");
  }
  return <article className="grid gap-8 border-t py-6 lg:grid-cols-2">
    <section className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground"><span className="capitalize">{row.posts?.platform}</span><span>{row.language}</span><span>{new Date(row.created_at).toLocaleDateString()}</span></div>
      <PostContext text={row.posts?.text ?? ""} parentText={row.posts?.parent_text} />
      {row.posts?.post_url ? <><a className="inline-flex items-center gap-2 break-all text-sm text-primary underline" href={row.posts.post_url} target="_blank" rel="noreferrer"><ExternalLink className="size-4 shrink-0" />Original post · {row.posts.post_url}</a><p className="text-xs text-muted-foreground">If the post doesn't load, sign in to Bluesky. The author may limit who can see it, or it may have been deleted.</p></> : <span className="text-sm text-muted-foreground">Manually pasted · no source link supplied</span>}
      {!!row.posts?.matched_phrases.length && <p className="text-sm text-muted-foreground">Matched: {row.posts.matched_phrases.join(" · ")}</p>}
    </section>
    <section className="min-w-0 space-y-4">
      <div className="flex flex-wrap gap-3"><strong className={row.action === "escalate" ? "text-destructive" : "text-primary"}>{row.action.toUpperCase()}</strong><span>{row.category.replaceAll("_", " ")}</span><span className="text-muted-foreground">Severity {row.severity}/5</span></div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm"><dt className="font-semibold text-muted-foreground">Target</dt><dd>{row.target_group || "—"}</dd><dt className="font-semibold text-muted-foreground">Context</dt><dd>{row.context_note || "—"}</dd></dl>
      <p className="break-words">{row.action_reason}</p>
      <ReferenceList ids={row.reference_ids} />
      {row.action === "reply" && <><div className="flex flex-wrap justify-between gap-2 text-sm"><Label htmlFor={`reply-${row.id}`}>AI-written reply</Label><span className="text-muted-foreground">{row.reply_strategy} · {row.status}</span></div><Textarea id={`reply-${row.id}`} value={reply} onChange={e => setReply(e.target.value)} maxLength={4000} rows={4} disabled={row.status !== "pending"} />{row.status === "approved" && <Button variant="outline" onClick={async () => { try { await navigator.clipboard.writeText(reply); toast.success("Copied AI-written reply"); } catch { toast.error("Could not copy reply"); } }}><Copy className="size-4" />Copy approved reply</Button>}</>}
      {row.status === "pending" && <><Label htmlFor={`note-${row.id}`}>Reviewer note {row.action !== "reply" && "(required to reject)"}</Label><Textarea id={`note-${row.id}`} value={note} onChange={e => setNote(e.target.value)} maxLength={4000} rows={2} /><div className="flex flex-wrap gap-2">{row.action === "reply" && <Button disabled={busy || !reply.trim()} onClick={() => review("approved")}><Check className="size-4" />Approve</Button>}<Button variant="outline" disabled={busy || !note.trim()} onClick={() => review("rejected")}><X className="size-4" />Reject</Button></div></>}
      <p className="text-xs text-muted-foreground">AI-written · Human approval required · Not posted</p>
    </section>
  </article>;
}