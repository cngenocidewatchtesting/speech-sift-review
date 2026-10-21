import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const names = z.enum(["INGEST_API_KEY", "REDDIT_CLIENT_ID", "REDDIT_CLIENT_SECRET", "REDDIT_USER_AGENT"]);

async function requireAdmin(context: { supabase: any; userId: string }) {
  const r = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (r.error || !r.data) throw new Error("Only admins can manage API keys");
}

/** Lists which keys are set. Never returns values. */
export const listApiKeys = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const staff = await context.supabase.rpc("is_staff", { _user_id: context.userId });
  if (staff.error || !staff.data) throw new Error("Reviewer access required");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const rows = await supabaseAdmin.from("app_api_keys").select("name, updated_at");
  if (rows.error) throw rows.error;
  return names.options.map((n) => {
    const row = rows.data.find((r) => r.name === n);
    return { name: n, saved: !!row || !!process.env[n], updated_at: row?.updated_at ?? null };
  });
});

export const saveApiKey = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator(z.object({ name: names, value: z.string().trim().max(4000) }))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const r = data.value
      ? await supabaseAdmin.from("app_api_keys").upsert({ name: data.name, value: data.value, updated_by: context.userId, updated_at: new Date().toISOString() })
      : await supabaseAdmin.from("app_api_keys").delete().eq("name", data.name);
    if (r.error) throw r.error;
    return { ok: true };
  });
