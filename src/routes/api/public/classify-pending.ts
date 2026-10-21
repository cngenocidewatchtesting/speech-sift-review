import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { classifyPendingPosts } from "@/lib/classify.server";
import { z } from "zod";

export const Route = createFileRoute("/api/public/classify-pending")({ server: { handlers: { POST: async ({ request }) => {
  const denied = await authenticateCronRequest(request);
  if (denied) return denied;
  if (!z.object({}).strict().safeParse(await request.json().catch(() => null)).success) return Response.json({ error: "Invalid body" }, { status: 400 });
  const result = await classifyPendingPosts();
  return Response.json(result, { status: "error" in result ? result.status ?? 502 : 200 });
} } } });