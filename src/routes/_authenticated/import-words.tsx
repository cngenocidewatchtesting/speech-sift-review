import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MONITOR_LABELS, MONITOR_LABEL, type MonitorLabel } from "@/lib/monitoring";
import { parseWordList } from "@/lib/word-import";
import { pageMeta } from "@/lib/page-meta";
import ngramCsv from "@/lib/fixtures/refined_ngram_dict.csv?raw";
import hatexplainCsv from "@/lib/fixtures/hatexplain_terms.csv?raw";

const DATASETS = [
  { name: "HateXplain terms", note: `${hatexplainCsv.trim().split("\n").length} slurs and phrases marked by annotators in HateXplain (Mathew et al., 2021, CC BY 4.0)`, text: hatexplainCsv },
  { name: "Refined n-gram dictionary", note: "178 phrases from your uploaded refined_ngram_dict.csv", text: ngramCsv },
];

export const Route = createFileRoute("/_authenticated/import-words")({ head: () => pageMeta("Import word lists", "Paste datasets of words and phrases to search for hate speech."), component: ImportWords });

function ImportWords() {
  const [text, setText] = useState(""); const [language, setLanguage] = useState("en"); const [category, setCategory] = useState<MonitorLabel>("hate_speech"); const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const parsed = useMemo(() => parseWordList(text, { language, category }), [text, language, category]);
  async function readFile(f?: File) { if (f) setText(await f.text()); }
  async function save() {
    setBusy(true);
    let added = 0;
    for (let i = 0; i < parsed.rows.length; i += 500) {
      const r = await supabase.from("watchlist").upsert(parsed.rows.slice(i, i + 500), { onConflict: "phrase,language,category", ignoreDuplicates: true }).select("id");
      if (r.error) { setBusy(false); return void toast.error(r.error.message); }
      added += r.data.length;
    }
    setBusy(false); await qc.invalidateQueries({ queryKey: ["watchlist"] });
    toast.success(`${added} new phrases added${parsed.rows.length - added ? `, ${parsed.rows.length - added} already on the watchlist` : ""}`); setText("");
  }
  return <div className="max-w-4xl space-y-6">
    <h1 className="text-3xl">Import word lists</h1>
    <p className="text-sm text-muted-foreground">One word or phrase per line. Optionally add language and category after commas: <code className="bg-muted px-1">phrase,language,category</code>. Imported phrases are searched on Bluesky every hour. Collection rotates through the list in batches, so a long list takes several hours to cover.</p>
    <div className="space-y-2"><h2 className="text-lg">Available datasets</h2><ul className="divide-y border">{DATASETS.map((d) => <li key={d.name} className="flex flex-wrap items-center justify-between gap-3 p-3"><div><p className="font-medium">{d.name}</p><p className="text-xs text-muted-foreground">{d.note}</p></div><Button variant="outline" size="sm" onClick={() => setText(d.text)}>Load</Button></li>)}</ul></div>
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="space-y-2"><Label htmlFor="lang">Default language</Label><Input id="lang" value={language} onChange={(e) => setLanguage(e.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="cat">Default category</Label><select id="cat" value={category} onChange={(e) => setCategory(e.target.value as MonitorLabel)} className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm">{MONITOR_LABELS.filter((l) => l !== "not_violating").map((l) => <option key={l} value={l}>{MONITOR_LABEL[l]}</option>)}</select></div>
      <div className="space-y-2"><Label htmlFor="file">Or load a file (.txt, .csv)</Label><Input id="file" type="file" accept=".txt,.csv,.tsv,text/plain,text/csv" onChange={(e) => readFile(e.target.files?.[0])} /></div>
    </div>
    <div className="space-y-2"><Label htmlFor="words">Dataset</Label><Textarea id="words" rows={14} className="font-mono text-sm" placeholder={"vermin\nohyra,sv,dehumanization\n\"wipe them out\",en,incitement_to_genocide"} value={text} onChange={(e) => setText(e.target.value)} /></div>
    <div className="flex flex-wrap items-center gap-4"><Button disabled={busy || !parsed.rows.length} onClick={save}><Upload className="size-4" />{busy ? "Importing…" : `Add ${parsed.rows.length} to watchlist`}</Button><Link to="/watchlist" className="text-sm text-primary underline">View watchlist</Link></div>
    {!!parsed.errors.length && <div className="border-l-2 border-destructive pl-3 text-sm text-destructive"><p className="font-semibold">{parsed.errors.length} lines skipped</p>{parsed.errors.slice(0, 10).map((e) => <p key={e}>{e}</p>)}</div>}
    {!!parsed.rows.length && <div className="overflow-x-auto border"><table className="w-full text-left text-sm"><thead className="bg-muted text-muted-foreground"><tr><th className="p-2">Phrase</th><th className="p-2">Language</th><th className="p-2">Category</th></tr></thead><tbody>{parsed.rows.slice(0, 50).map((r) => <tr key={`${r.phrase}|${r.language}|${r.category}`} className="border-t"><td className="p-2">{r.phrase}</td><td className="p-2">{r.language}</td><td className="p-2">{MONITOR_LABEL[r.category]}</td></tr>)}</tbody></table>{parsed.rows.length > 50 && <p className="p-2 text-xs text-muted-foreground">Showing 50 of {parsed.rows.length}</p>}</div>}
  </div>;
}
