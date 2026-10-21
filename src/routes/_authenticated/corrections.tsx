import { pageMeta } from "@/lib/page-meta";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const correctionsQuery = queryOptions({
  queryKey: ["corrections"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("corrections")
      .select("*, library_entries(id, status, posts(text, post_url))")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const Route = createFileRoute("/_authenticated/corrections")({
  head: () => pageMeta("Corrections", "Resolve correction requests for confirmed library entries."),
  loader: ({ context }) => context.queryClient.ensureQueryData(correctionsQuery),
  component: Corrections,
});

function Corrections() {
  const { data } = useSuspenseQuery(correctionsQuery);
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [show, setShow] = useState<"open" | "resolved">("open");

  async function resolve(id: string, entryId: string, outcome: "corrected" | "withdrawn" | "keep") {
    const n = notes[id]?.trim();
    if (!n) return void toast.error("Add resolution notes first.");
    const { error } = await supabase.from("corrections").update({ status: "resolved", resolution_notes: n }).eq("id", id);
    if (error) return void toast.error(error.message);
    if (outcome !== "keep") {
      const r = await supabase.from("library_entries").update({ status: outcome }).eq("id", entryId);
      if (r.error) return void toast.error(r.error.message);
    }
    toast.success("Resolved");
    qc.invalidateQueries({ queryKey: ["corrections"] });
    qc.invalidateQueries({ queryKey: ["library"] });
  }

  const rows = data.filter((c) => c.status === show);
  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <h1 className="text-3xl">Corrections</h1>
        <div className="flex gap-1">
          {(["open", "resolved"] as const).map((s) => (
            <Button key={s} size="sm" variant={show === s ? "secondary" : "ghost"} onClick={() => setShow(s)}>
              {s === "open" ? "Open" : "Resolved"} ({data.filter((c) => c.status === s).length})
            </Button>
          ))}
        </div>
      </div>
      <div className="space-y-4">
        {rows.map((c) => (
          <div key={c.id} className="rounded-lg border bg-card p-5">
            <div className="text-xs text-muted-foreground">
              {new Date(c.created_at).toLocaleString()} · entry status: {c.library_entries?.status}
            </div>
            <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{c.library_entries?.posts?.text}</p>
            <p className="mt-2"><span className="font-medium">Reason:</span> {c.reason}</p>
            {c.status === "open" ? (
              <div className="mt-3 space-y-2">
                <Textarea rows={2} placeholder="Resolution notes" value={notes[c.id] ?? ""} onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })} />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => resolve(c.id, c.library_entry_id, "corrected")}>Mark entry corrected</Button>
                  <Button size="sm" variant="secondary" onClick={() => resolve(c.id, c.library_entry_id, "withdrawn")}>Withdraw entry</Button>
                  <Button size="sm" variant="outline" onClick={() => resolve(c.id, c.library_entry_id, "keep")}>Keep as is</Button>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm"><span className="font-medium">Resolution:</span> {c.resolution_notes}</p>
            )}
          </div>
        ))}
        {!rows.length && <p className="text-muted-foreground">Nothing here.</p>}
      </div>
    </div>
  );
}
