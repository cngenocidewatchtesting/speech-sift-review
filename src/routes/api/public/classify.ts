import { createFileRoute } from "@tanstack/react-router";
import { callClaude, checkApiKey, ClassificationError, parseMonitorClassification } from "@/lib/classify.server";
import { z } from "zod";

// Checks one piece of text (e.g. an Instagram comment draft from the Speech Sift browser extension).
// Nothing is saved: the result is only returned to the caller.
// Copy this file to: src/routes/api/public/classify.ts

const MAX_CHARS = 2000;

const bodySchema = z.object({
  text: z.string().trim().min(1).max(MAX_CHARS),
  platform: z.string().max(40).optional(),
  source: z.string().max(40).optional(),
});

export const Route = createFileRoute("/api/public/classify")({ server: { handlers: { POST: async ({ request }) => {
  const denied = await checkApiKey(request);
  if (denied) return denied;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: `Send {"text": "..."} with 1 to ${MAX_CHARS} characters` }, { status: 400 });

  // Respect the same pause switch as the main classifier (e.g. when AI credits run out).
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const pause = await supabaseAdmin.from("collection_jobs").select("paused,message").eq("name", "classifier").maybeSingle();
  if (pause.data?.paused) return Response.json({ error: pause.data.message ?? "Classification is paused" }, { status: 503 });

  const { text, platform } = parsed.data;
  try {
    const raw = await callClaude(`PLATFORM: ${platform ?? "instagram"}\nLANGUAGE: unknown\n\nPARENT:\n(none)\n\nPOST:\n${text}`);
    const result = parseMonitorClassification(raw);
    return Response.json({ ...result, flagged: result.label !== "not_violating" });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Classification failed";
    console.error(`[api/public/classify] ${message}`);
    return Response.json({ error: message }, { status: e instanceof ClassificationError ? e.status : 502 });
  }
} } } });
