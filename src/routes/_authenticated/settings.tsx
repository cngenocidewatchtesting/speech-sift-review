import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { collectionQuery } from "@/lib/watchlist";
import { settingsSchema } from "@/lib/monitoring";
import { pageMeta } from "@/lib/page-meta";
import { ApiKeySettings } from "@/components/ApiKeySettings";
import { useMe } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/settings")({ head: () => pageMeta("Collection & retention", "Source collection status and rejected-post retention settings."), loader: ({ context }) => context.queryClient.ensureQueryData(collectionQuery), component: Settings });
function Settings() {
  const { data } = useSuspenseQuery(collectionQuery);
  const [settings, setSettings] = useState(data.settings);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const me = useMe();
  async function save(e: React.FormEvent) {
    e.preventDefault(); const result = settingsSchema.safeParse(settings);
    if (!result.success) return void toast.error(result.error.issues[0]?.message ?? "Invalid settings");
    setBusy(true);
    const saved = await supabase.from("collection_settings").upsert({ id: "main", ...result.data, updated_at: new Date().toISOString() });
    setBusy(false); if (saved.error) return void toast.error(saved.error.message);
    qc.invalidateQueries({ queryKey: ["collection"] }); toast.success("Settings saved");
  }
  async function resume() {
    if (!confirm("Resume classification only after access or credits are restored?")) return;
    const result = await supabase.rpc("resume_collection_classifier");
    if (result.error) return void toast.error(result.error.message);
    qc.invalidateQueries({ queryKey: ["collection"] }); toast.success("Classification resumed");
  }
  return <div className="max-w-3xl space-y-8"><h1 className="text-3xl">Settings</h1><section className="space-y-3 border-y py-5"><h2 className="text-xl">Reply safeguards</h2><label className="flex items-center gap-3"><input type="checkbox" checked disabled />Require human approval</label><p className="text-sm text-muted-foreground">Always required · AI-written replies · Automatic posting disabled</p></section><section className="space-y-3 border-b pb-5"><div className="flex items-baseline justify-between"><h2 className="text-xl">Automation</h2><span className="text-sm text-muted-foreground">Planned · not active yet</span></div><p className="text-sm text-muted-foreground">Room for later automation. Each option stays switched off until it is built and set up.</p>{[["Post approved replies with one click", "Sends a reply you approved to the platform. A person still approves and sends each one."], ["Scheduled trust-and-safety reports", "Emails the per-platform report on a fixed schedule."], ["Faster analysis", "Analyzes new posts as soon as they are collected instead of hourly batches."], ["Alerts for escalations", "Notifies reviewers when a post needs escalation."]].map(([t, d]) => <label key={t} className="flex items-start gap-3 opacity-60"><input type="checkbox" disabled className="mt-1" /><span><span className="block">{t}</span><span className="text-sm text-muted-foreground">{d}</span></span></label>)}<p className="text-xs text-muted-foreground">Replies are never posted without human approval.</p></section><form onSubmit={save} className="space-y-7">
    <section className="space-y-4 border-y py-5"><h2 className="text-xl">Sources</h2>{(["bluesky", "reddit"] as const).map(p => { const unavailable = p === "reddit"; return <label key={p} className={`flex items-center gap-3 ${unavailable ? "opacity-60" : ""}`}><input type="checkbox" disabled={unavailable} checked={unavailable ? false : settings[`${p}_enabled`]} onChange={e => setSettings({ ...settings, [`${p}_enabled`]: e.target.checked })} /><span className="capitalize">{p}</span><span className="ml-auto text-sm text-muted-foreground">{unavailable ? "Needs approved Reddit API access, currently unavailable" : "Hourly"}</span></label>; })}</section>
    <section className="space-y-4"><h2 className="text-xl">Rejected posts</h2><label className="flex items-center gap-3"><input type="checkbox" checked={settings.retention_enabled} onChange={e => setSettings({ ...settings, retention_enabled: e.target.checked })} />Automatic deletion</label><div className="flex items-center gap-3"><Label htmlFor="days">Days after rejection</Label><Input id="days" className="w-24" type="number" min={1} max={365} value={settings.rejected_retention_days} onChange={e => setSettings({ ...settings, rejected_retention_days: Number(e.target.value) })} required /></div><p className="text-sm text-muted-foreground">Cleanup runs daily. Confirmed and escalated posts are retained.</p></section>
    <Button disabled={busy}>Save settings</Button>
  </form><section className="space-y-3 border-t pt-5"><div className="flex items-baseline justify-between"><h2 className="text-xl">Processing status</h2><span className="text-sm text-muted-foreground">{data.pending} pending</span></div>{data.jobs.map(j => <div key={j.name} className="border-b py-3"><div className="flex justify-between"><span className="font-medium">{j.name.replace("collector-", "")}</span><span className="text-sm text-muted-foreground">{j.paused ? "Paused" : j.last_success_at ? "Ready" : "Awaiting first run"}</span></div>{j.message && <p className="mt-2 text-sm text-destructive">{j.message}</p>}<p className="mt-1 text-xs text-muted-foreground">Last successful run: {j.last_success_at ? new Date(j.last_success_at).toLocaleString() : "Never"} · {j.last_inserted} processed</p>{j.name === "classifier" && j.paused && <Button className="mt-3" variant="outline" onClick={resume}>Resume after access is restored</Button>}</div>)}{!data.jobs.length && <p className="text-sm text-muted-foreground">Awaiting first scheduled run.</p>}</section><ApiKeySettings isAdmin={!!me?.isAdmin} /></div>;
}