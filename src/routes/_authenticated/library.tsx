import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Disclaimer } from "@/components/Disclaimer";
import { LibraryFilterBar } from "@/components/LibraryFilterBar";
import { monitorLabel } from "@/lib/monitoring";
import { pageMeta } from "@/lib/page-meta";
import { downloadFile, libraryCsv, platformReport } from "@/lib/reports";
import { Download, FileText } from "lucide-react";
import { applyFilters, emptyFilters, libraryQuery } from "@/lib/library";

export const Route = createFileRoute("/_authenticated/library")({
  head: () => pageMeta("Library", "Search confirmed candidates and export platform-specific trust-and-safety reports."),
  loader: ({ context }) => context.queryClient.ensureQueryData(libraryQuery),
  component: Library,
});

function Library() {
  const { data } = useSuspenseQuery(libraryQuery);
  const qc = useQueryClient();
  const [f, setF] = useState(emptyFilters);
  const [correcting, setCorrecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const rows = applyFilters(data, f);

  async function withdraw(id: string) {
    if (!confirm("Withdraw this entry from the library?")) return;
    const { error } = await supabase.from("library_entries").update({ status: "withdrawn" }).eq("id", id);
    if (error) return void toast.error(error.message);
    toast.success("Entry withdrawn");
    qc.invalidateQueries({ queryKey: ["library"] });
  }
  async function requestCorrection() {
    if (!correcting || !reason.trim() || reason.length > 4000) return;
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return void toast.error("Sign in to request a correction");
    const { error } = await supabase.from("corrections").insert({ library_entry_id: correcting, reason: reason.trim(), requested_by: u.user.id });
    if (error) return void toast.error(error.message);
    toast.success("Correction requested");
    setCorrecting(null);
    setReason("");
    qc.invalidateQueries({ queryKey: ["corrections"] });
  }

  return (
    <div>
      <h1 className="mb-4 text-3xl">Library</h1>
      <Disclaimer />
      <LibraryFilterBar rows={data} f={f} set={setF} />
      <div className="mb-5 flex flex-wrap gap-2"><Button variant="outline" disabled={!rows.some(r => r.status !== "withdrawn")} onClick={() => downloadFile(libraryCsv(rows), "speech-review-library.csv", "text/csv;charset=utf-8")}><Download className="size-4" />CSV</Button>{[...new Set(rows.filter(r => r.status !== "withdrawn").map(r => r.posts?.platform).filter((p): p is string => !!p))].map(p => <Button key={p} variant="outline" onClick={() => downloadFile(platformReport(rows, p), `${p}-trust-and-safety.txt`, "text/plain;charset=utf-8")}><FileText className="size-4" />{p} report</Button>)}</div>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-3">Post</th><th className="p-3">Category</th><th className="p-3">Target</th>
              <th className="p-3">Sev.</th><th className="p-3">Lang</th><th className="p-3">Platform</th>
              <th className="p-3">Confirmed</th><th className="p-3">Status</th><th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t align-top">
                <td className="max-w-sm p-3">
                  <p className="line-clamp-2">{r.posts?.text}</p>
                  <a href={r.posts?.post_url} target="_blank" rel="noreferrer" className="text-xs text-primary underline">link</a>
                </td>
                <td className="p-3">{monitorLabel(r.reviews?.final_label, r.reviews?.final_category)}</td>
                <td className="p-3">{r.reviews?.final_target_group ?? "—"}</td>
                <td className="p-3">{r.reviews?.final_severity}</td>
                <td className="p-3">{r.posts?.language}</td>
                <td className="p-3">{r.posts?.platform}</td>
                <td className="p-3 whitespace-nowrap">{r.reviews?.reviewed_at.slice(0, 10)}</td>
                <td className="p-3">
                  {r.status}
                  {r.export_batch_id && <div className="text-xs text-muted-foreground">exported</div>}
                </td>
                <td className="p-3 whitespace-nowrap">
                  <Button size="sm" variant="ghost" onClick={() => setCorrecting(r.id)}>Correct</Button>
                  {r.status !== "withdrawn" && <Button size="sm" variant="ghost" onClick={() => withdraw(r.id)}>Withdraw</Button>}
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={9} className="p-6 text-center text-muted-foreground">No entries match.</td></tr>}
          </tbody>
        </table>
      </div>
      <Dialog open={!!correcting} onOpenChange={(o) => !o && setCorrecting(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Request a correction</DialogTitle></DialogHeader>
          <Textarea maxLength={4000} rows={4} placeholder="What should change and why?" value={reason} onChange={(e) => setReason(e.target.value)} />
          <DialogFooter>
            <Button disabled={!reason.trim()} onClick={requestCorrection}>Submit request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
