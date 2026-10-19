import { createFileRoute } from "@tanstack/react-router";
import { checkApiKey, classifyPost } from "@/lib/classify.server";

type InPost = {
  platform: string;
  post_url: string;
  external_id: string;
  author_handle?: string | null;
  text: string;
  language?: string | null;
  posted_at?: string | null;
  parent_text?: string | null;
  archive_url?: string | null;
};

async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s.trim().toLowerCase()));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const Route = createFileRoute("/api/public/ingest-posts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = checkApiKey(request);
        if (denied) return denied;
        const body = await request.json().catch(() => null);
        if (!Array.isArray(body)) return Response.json({ error: "Body must be a JSON array of posts" }, { status: 400 });

        const invalid: number[] = [];
        const rows = [];
        for (const [i, p] of (body as InPost[]).entries()) {
          if (!p || !p.platform || !p.post_url || !p.external_id || !p.text) { invalid.push(i); continue; }
          rows.push({
            platform: String(p.platform),
            post_url: String(p.post_url),
            external_id: String(p.external_id),
            author_handle_hash: p.author_handle ? await sha256(String(p.author_handle)) : null,
            text: String(p.text),
            language: p.language ?? null,
            posted_at: p.posted_at ?? null,
            parent_text: p.parent_text ?? null,
            archive_url: p.archive_url ?? null,
          });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        let inserted: { id: string }[] = [];
        if (rows.length) {
          const { data, error } = await supabaseAdmin
            .from("posts")
            .upsert(rows, { onConflict: "platform,external_id", ignoreDuplicates: true })
            .select("id");
          if (error) {
            console.error("[ingest-posts] insert failed:", error.message);
            return Response.json({ error: "Insert failed" }, { status: 500 });
          }
          inserted = data ?? [];
        }

        const results = [];
        for (const r of inserted) results.push({ post_id: r.id, ...(await classifyPost(r.id)) });

        return Response.json({
          received: body.length,
          inserted: inserted.length,
          duplicates: rows.length - inserted.length,
          invalid,
          classified: results.filter((r) => r.ok).length,
          classification_failures: results.filter((r) => !r.ok).map((r) => r.post_id),
        });
      },
    },
  },
});
