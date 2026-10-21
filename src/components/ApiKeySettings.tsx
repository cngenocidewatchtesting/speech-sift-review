import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { listApiKeys, saveApiKey } from "@/lib/api-keys.functions";

const LABELS: Record<string, string> = {
  INGEST_API_KEY: "Incoming posts key",
  REDDIT_CLIENT_ID: "Reddit client ID",
  REDDIT_CLIENT_SECRET: "Reddit client secret",
  REDDIT_USER_AGENT: "Reddit user agent",
};
type Name = "INGEST_API_KEY" | "REDDIT_CLIENT_ID" | "REDDIT_CLIENT_SECRET" | "REDDIT_USER_AGENT";

export function ApiKeySettings({ isAdmin }: { isAdmin: boolean }) {
  const list = useServerFn(listApiKeys); const save = useServerFn(saveApiKey);
  const [keys, setKeys] = useState<{ name: Name; saved: boolean }[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const load = () => list().then(setKeys).catch((e) => toast.error(e instanceof Error ? e.message : "Could not load keys"));
  useEffect(() => { load(); }, []);
  async function submit(name: Name, clear = false) {
    setBusy(name);
    try { await save({ data: { name, value: clear ? "" : values[name] ?? "" } }); setValues({ ...values, [name]: "" }); await load(); toast.success(clear ? "Key removed" : "Key saved"); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Could not save key"); } finally { setBusy(null); }
  }
  return <section className="space-y-4 border-t pt-5">
    <h2 className="text-xl">API keys</h2>
    <p className="text-sm text-muted-foreground">Saved keys are never shown again. {isAdmin ? "" : "Only admins can change them."}</p>
    {keys.map((k) => <div key={k.name} className="grid gap-2 sm:grid-cols-[200px_1fr_auto] sm:items-center">
      <Label htmlFor={k.name}>{LABELS[k.name]}</Label>
      <Input id={k.name} type="password" autoComplete="off" disabled={!isAdmin} placeholder={k.saved ? "Saved · enter a new value to replace" : "Not set"} value={values[k.name] ?? ""} onChange={(e) => setValues({ ...values, [k.name]: e.target.value })} />
      <div className="flex gap-2"><Button type="button" disabled={!isAdmin || busy === k.name || !values[k.name]?.trim()} onClick={() => submit(k.name)}>Save</Button>{k.saved && <Button type="button" variant="ghost" disabled={!isAdmin || busy === k.name} onClick={() => submit(k.name, true)}>Remove</Button>}</div>
    </div>)}
  </section>;
}
