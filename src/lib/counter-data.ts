import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
export const counterQuery = queryOptions({ queryKey: ["counter-analyses"], queryFn: async () => {
  const result = await supabase.from("analyses").select("*, posts(*)").order("created_at", { ascending: false });
  if (result.error) throw result.error;
  return result.data;
} });
export type CounterRow = Database["public"]["Tables"]["analyses"]["Row"] & { posts: Database["public"]["Tables"]["posts"]["Row"] | null };
export const incomingQuery = queryOptions({ queryKey: ["counter-incoming"], queryFn: async () => {
  const result = await supabase.from("posts").select("*, analyses(id)").in("status", ["pending", "classified", "escalated"]).order("collected_at", { ascending: false }).limit(100);
  if (result.error) throw result.error;
  return result.data.filter(p => !p.analyses.length);
} });