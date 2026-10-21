import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { collectSource } from "@/lib/collection.server";
import { z } from "zod";

export const Route = createFileRoute("/api/public/collect-bluesky")({ server: { handlers: { POST: async ({ request }) => {
  const denied = await authenticateCronRequest(request);
  if (denied) return denied;
  if (!z.object({}).strict().safeParse(await request.json().catch(() => null)).success) return Response.json({ error: "Invalid body" }, { status: 400 });
  const result = await collectSource("bluesky");
  return Response.json(result, { status: "error" in result ? 502 : 200 });
} } } });