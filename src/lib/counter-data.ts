import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
export const counterQuery = queryOptions({ queryKey: ["counter-analyses"], queryFn: async () => {
  const result = await supabase.from("analyses").select("*, posts(*)").order("created_at", { ascending: false });
  if (result.error) throw result.error;
  return result.data;
} });
export type CounterRow = Awaited<ReturnType<typeof counterQuery.queryFn extends (...args: never[]) => infer R ? () => R : never>>[number];
export const incomingQuery = queryOptions({ queryKey: ["counter-incoming"], queryFn: async () => {
  const result = await supabase.from("posts").select("*, analyses(id)").in("status", ["pending", "classified", "escalated"]).order("collected_at", { ascending: false }).limit(100);
  if (result.error) throw result.error;
  return result.data.filter(p => !p.analyses.length);
} });