import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Pencil, Trash2, X, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MONITOR_LABELS, MONITOR_LABEL, watchlistSchema, type MonitorLabel } from "@/lib/monitoring";
import { watchlistQuery } from "@/lib/watchlist";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/_authenticated/watchlist")({ head: () => pageMeta("Watchlist", "Manage monitored phrases, language codes, and category tags."), loader: ({ context }) => context.queryClient.ensureQueryData(watchlistQuery), component: Watchlist });
function Watchlist() {
  const { data } = useSuspenseQuery(watchlistQuery);
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [phrase, setPhrase] = useState("");
  const [language, setLanguage] = useState("en");
  const [category, setCategory] = useState<MonitorLabel>("hate_speech");
  const [busy, setBusy] = useState(false);
  function reset() { setEditing(null); setPhrase(""); setLanguage("en"); setCategory("hate_speech"); }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const result = watchlistSchema.safeParse({ phrase, language, category, enabled: data.find(r => r.id === editing)?.enabled ?? true });
    if (!result.success) return void toast.error(result.error.issues[0]?.message ?? "Invalid phrase");
    setBusy(true);
    const saved = editing ? await supabase.from("watchlist").update(result.data).eq("id", editing) : await supabase.from("watchlist").insert(result.data);
    setBusy(false);
    if (saved.error) return void toast.error(saved.error.message);
    reset(); qc.invalidateQueries({ queryKey: ["watchlist"] }); toast.success(editing ? "Phrase updated" : "Phrase added");
  }
  async function remove(id: string) {
    if (!confirm("Delete this watchlist phrase?")) return;
    const result = await supabase.from("watchlist").delete().eq("id", id);
    if (result.error) return void toast.error(result.error.message);
    if (editing === id) reset();
    qc.invalidateQueries({ queryKey: ["watchlist"] });
  }
  async function toggle(id: string, enabled: boolean) {
    const result = await supabase.from("watchlist").update({ enabled }).eq("id", id);
    if (result.error) return void toast.error(result.error.message);
    qc.invalidateQueries({ queryKey: ["watchlist"] });
  }
  return <div className="space-y-6">
    <div className="flex items-baseline justify-between"><h1 className="text-3xl">Watchlist</h1><span className="text-sm text-muted-foreground">{data.length} phrases</span></div>
    <form onSubmit={save} className="grid gap-3 border-y py-5 sm:grid-cols-[minmax(180px,1fr)_100px_minmax(180px,1fr)_auto]">
      <div className="space-y-1"><Label htmlFor="phrase">Phrase or word</Label><Input id="phrase" value={phrase} onChange={e => setPhrase(e.target.value)} maxLength={200} required /></div>
      <div className="space-y-1"><Label htmlFor="language">Language</Label><Input id="language" value={language} onChange={e => setLanguage(e.target.value)} maxLength={35} required /></div>
      <div className="space-y-1"><Label htmlFor="tag">Category tag</Label><select id="tag" className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm" value={category} onChange={e => setCategory(e.target.value as MonitorLabel)}>{MONITOR_LABELS.map(c => <option key={c} value={c}>{MONITOR_LABEL[c]}</option>)}</select></div>
      <div className="flex items-end gap-2"><Button disabled={busy} type="submit">{editing ? <Check className="size-4" /> : <Plus className="size-4" />}{editing ? "Save" : "Add phrase"}</Button>{editing && <Button type="button" variant="ghost" size="icon" aria-label="Cancel editing" title="Cancel editing" onClick={reset}><X className="size-4" /></Button>}</div>
    </form>
    <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs uppercase text-muted-foreground"><tr><th className="p-3">Phrase</th><th className="p-3">Language</th><th className="p-3">Category</th><th className="p-3">Active</th><th className="p-3" /></tr></thead><tbody>{data.map(r => <tr key={r.id} className="border-t"><td className="p-3 font-medium">{r.phrase}</td><td className="p-3">{r.language}</td><td className="p-3">{MONITOR_LABEL[r.category as MonitorLabel]}</td><td className="p-3"><input type="checkbox" aria-label={`Monitor ${r.phrase}`} checked={r.enabled} onChange={e => toggle(r.id, e.target.checked)} /></td><td className="p-3"><div className="flex gap-1"><Button variant="ghost" size="icon" aria-label={`Edit ${r.phrase}`} title="Edit phrase" onClick={() => { setEditing(r.id); setPhrase(r.phrase); setLanguage(r.language); setCategory(r.category as MonitorLabel); }}><Pencil className="size-4" /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${r.phrase}`} title="Delete phrase" onClick={() => remove(r.id)}><Trash2 className="size-4" /></Button></div></td></tr>)}</tbody></table>{!data.length && <p className="py-10 text-center text-muted-foreground">No watchlist phrases yet.</p>}</div>
  </div>;
}