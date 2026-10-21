import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_SETTINGS } from "./monitoring";
export const watchlistQuery = queryOptions({ queryKey: ["watchlist"], queryFn: async () => {
  const result = await supabase.from("watchlist").select("*").order("created_at");
  if (result.error) throw result.error;
  return result.data;
} });
export const collectionQuery = queryOptions({ queryKey: ["collection"], queryFn: async () => {
  const [settings, jobs, pending] = await Promise.all([
    supabase.from("collection_settings").select("*").eq("id", "main").maybeSingle(),
    supabase.from("collection_jobs").select("*").order("name"),
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  if (settings.error) throw settings.error;
  if (jobs.error) throw jobs.error;
  if (pending.error) throw pending.error;
  return { settings: settings.data ?? DEFAULT_SETTINGS, jobs: jobs.data, pending: pending.count ?? 0 };
} });