import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { z } from "zod";

export const Route = createFileRoute("/api/public/retention")({ server: { handlers: { POST: async ({ request }) => {
  const denied = await authenticateCronRequest(request);
  if (denied) return denied;
  if (!z.object({}).strict().safeParse(await request.json().catch(() => null)).success) return Response.json({ error: "Invalid body" }, { status: 400 });
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const result = await supabaseAdmin.rpc("delete_expired_rejected_posts");
  return result.error ? Response.json({ error: "Retention cleanup failed" }, { status: 500 }) : Response.json({ deleted: result.data });
} } } });