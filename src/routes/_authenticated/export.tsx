import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Disclaimer } from "@/components/Disclaimer";
import { LibraryFilterBar } from "@/components/LibraryFilterBar";
import { applyFilters, emptyFilters, libraryQuery } from "@/lib/library";
import { toCsv } from "@/lib/stats";

export const Route = createFileRoute("/_authenticated/export")({
  head: () => ({ meta: [{ title: "Export — Speech Review Library" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(libraryQuery),
  component: ExportPage,
});

function download(content: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function ExportPage() {
  const { data } = useSuspenseQuery(libraryQuery);
  const qc = useQueryClient();
  const [f, setF] = useState(emptyFilters);
  const [onlyNew, setOnlyNew] = useState(true);
  const [files, setFiles] = useState<{ batch: string; csv: string; json: string } | null>(null);
  const rows = applyFilters(data, f).filter((r) => r.status !== "withdrawn" && (!onlyNew || !r.export_batch_id));

  async function prepare() {
    const batch = `batch-${new Date().toISOString().replace(/[:.]/g, "-")}`;
    const out = rows.map((r) => ({
      post_url: r.posts!.post_url,
      archive_url: r.posts!.archive_url ?? "",
      platform: r.posts!.platform,
      category: r.reviews!.final_category,
      target_group: r.reviews!.final_target_group ?? "",
      severity: r.reviews!.final_severity,
      confirmed_date: r.reviews!.reviewed_at.slice(0, 10),
      reviewer_rationale: r.reviews!.notes,
    }));
    const { error } = await supabase
      .from("library_entries")
      .update({ export_batch_id: batch, exported_at: new Date().toISOString() })
      .in("id", rows.map((r) => r.id));
    if (error) return void toast.error(error.message);
    setFiles({ batch, csv: toCsv(out), json: JSON.stringify({ batch_id: batch, entries: out }, null, 2) });
    toast.success(`${out.length} entries marked as ${batch}`);
    qc.invalidateQueries({ queryKey: ["library"] });
  }

  return (
    <div>
      <h1 className="mb-4 text-3xl">Export</h1>
      <Disclaimer />
      <LibraryFilterBar rows={data} f={f} set={(n) => { setF(n); setFiles(null); }} showSearch={false} />
      <label className="mb-6 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={onlyNew} onChange={(e) => { setOnlyNew(e.target.checked); setFiles(null); }} />
        Only entries not exported yet
      </label>
      <div className="rounded-lg border bg-card p-6">
        <p className="text-sm text-muted-foreground">
          {rows.length} entries match. Files include post URL, archive URL, platform, category, target group, severity,
          confirmed date and reviewer rationale. No reviewer names.
        </p>
        {!files ? (
          <Button className="mt-4" disabled={!rows.length} onClick={prepare}>Create export batch</Button>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm">{files.batch}</span>
            <Button variant="secondary" onClick={() => download(files.csv, `${files.batch}.csv`, "text/csv;charset=utf-8")}>Download CSV</Button>
            <Button variant="secondary" onClick={() => download(files.json, `${files.batch}.json`, "application/json")}>Download JSON</Button>
          </div>
        )}
      </div>
    </div>
  );
}
