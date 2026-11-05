import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { HATEXPLAIN_URL, toReferenceRow } from "@/lib/hatexplain";

// One-off loader for the HateXplain reference dataset. Idempotent (upsert on id).
export const Route = createFileRoute("/api/public/load-references")({ server: { handlers: { POST: async ({ request }) => {
  const denied = await authenticateCronRequest(request);
  if (denied) return denied;
  const res = await fetch(HATEXPLAIN_URL);
  if (!res.ok) return Response.json({ error: `Download failed (${res.status})` }, { status: 502 });
  const data = (await res.json()) as Record<string, Parameters<typeof toReferenceRow>[0]>;
  const rows = Object.values(data).map(toReferenceRow);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  for (let i = 0; i < rows.length; i += 1000) {
    const r = await supabaseAdmin.from("reference_posts").upsert(rows.slice(i, i + 1000), { onConflict: "id" });
    if (r.error) return Response.json({ error: r.error.message, loaded: i }, { status: 500 });
  }
  return Response.json({ loaded: rows.length });
} } } });
