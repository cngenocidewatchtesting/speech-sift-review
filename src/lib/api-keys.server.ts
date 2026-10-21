export const API_KEY_NAMES = ["INGEST_API_KEY", "REDDIT_CLIENT_ID", "REDDIT_CLIENT_SECRET", "REDDIT_USER_AGENT"] as const;
export type ApiKeyName = (typeof API_KEY_NAMES)[number];

/** Returns the key saved in Settings, falling back to the project secret. */
export async function getApiKey(name: ApiKeyName): Promise<string | undefined> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const row = await supabaseAdmin.from("app_api_keys").select("value").eq("name", name).maybeSingle();
  return row.data?.value || process.env[name] || undefined;
}
