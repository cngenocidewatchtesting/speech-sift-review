import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const libraryQuery = queryOptions({
  queryKey: ["library"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("library_entries")
      .select("*, posts(*), reviews(*)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});
export type LibraryRow = Awaited<ReturnType<NonNullable<typeof libraryQuery.queryFn>>>[number];

export type LibraryFilters = {
  q: string;
  category: string;
  target: string;
  language: string;
  platform: string;
  from: string;
  to: string;
  status: string;
};
export const emptyFilters: LibraryFilters = {
  q: "", category: "", target: "", language: "", platform: "", from: "", to: "", status: "active",
};

export function applyFilters(rows: LibraryRow[], f: LibraryFilters) {
  const q = f.q.toLowerCase();
  return rows.filter((r) => {
    const p = r.posts, v = r.reviews;
    if (!p || !v) return false;
    if (f.status && r.status !== f.status) return false;
    if (f.category && (v.final_label ?? v.final_category) !== f.category) return false;
    if (f.target && (v.final_target_group ?? "") !== f.target) return false;
    if (f.language && p.language !== f.language) return false;
    if (f.platform && p.platform !== f.platform) return false;
    const d = v.reviewed_at.slice(0, 10);
    if (f.from && d < f.from) return false;
    if (f.to && d > f.to) return false;
    if (q && !`${p.text} ${p.post_url} ${v.notes}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function distinct(rows: LibraryRow[], pick: (r: LibraryRow) => string | null | undefined) {
  return [...new Set(rows.map(pick).filter(Boolean) as string[])].sort();
}
