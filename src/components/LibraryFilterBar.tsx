import { Input } from "@/components/ui/input";
import { MONITOR_LABELS, MONITOR_LABEL } from "@/lib/monitoring";
import { distinct, type LibraryFilters, type LibraryRow } from "@/lib/library";

const sel = "h-9 rounded-md border border-input bg-card px-2 text-sm";

export function LibraryFilterBar({
  rows, f, set, showSearch = true,
}: { rows: LibraryRow[]; f: LibraryFilters; set: (f: LibraryFilters) => void; showSearch?: boolean }) {
  const up = (k: keyof LibraryFilters) => (e: { target: { value: string } }) => set({ ...f, [k]: e.target.value });
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {showSearch && <Input placeholder="Search text, URL, rationale…" className="w-64" value={f.q} onChange={up("q")} />}
      <select className={sel} value={f.category} onChange={up("category")}>
        <option value="">All categories</option>
        {MONITOR_LABELS.filter((c) => c !== "not_violating").map((c) => <option key={c} value={c}>{MONITOR_LABEL[c]}</option>)}
      </select>
      <select className={sel} value={f.target} onChange={up("target")}>
        <option value="">All target groups</option>
        {distinct(rows, (r) => r.reviews?.final_target_group).map((x) => <option key={x}>{x}</option>)}
      </select>
      <select className={sel} value={f.language} onChange={up("language")}>
        <option value="">All languages</option>
        {distinct(rows, (r) => r.posts?.language).map((x) => <option key={x}>{x}</option>)}
      </select>
      <select className={sel} value={f.platform} onChange={up("platform")}>
        <option value="">All platforms</option>
        {distinct(rows, (r) => r.posts?.platform).map((x) => <option key={x}>{x}</option>)}
      </select>
      <select className={sel} value={f.status} onChange={up("status")}>
        <option value="">Any status</option>
        <option value="active">Active</option>
        <option value="corrected">Corrected</option>
        <option value="withdrawn">Withdrawn</option>
      </select>
      <label className="text-sm text-muted-foreground">From <input type="date" className={sel} value={f.from} onChange={up("from")} /></label>
      <label className="text-sm text-muted-foreground">To <input type="date" className={sel} value={f.to} onChange={up("to")} /></label>
    </div>
  );
}
