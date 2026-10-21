import { createFileRoute } from "@tanstack/react-router";
import { checkApiKey, classifyPost } from "@/lib/classify.server";
import { z } from "zod";
import { hashAuthor } from "@/lib/collection.server";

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
        if (!Array.isArray(body) || body.length > 100) return Response.json({ error: "Body must be a JSON array of at most 100 posts" }, { status: 400 });

        const invalid: number[] = [];
        const rows = [];
        for (const [i, p] of (body as InPost[]).entries()) {
          const parsed = z.object({ platform: z.string().trim().min(1).max(50), post_url: z.string().url().max(2000).regex(/^https:\/\//), external_id: z.string().min(1).max(1000), author_handle: z.string().max(300).nullish(), text: z.string().min(1).max(50000), language: z.string().max(35).nullish(), posted_at: z.string().datetime({ offset: true }).nullish(), parent_text: z.string().max(50000).nullish(), archive_url: z.string().url().max(2000).regex(/^https:\/\//).nullish() }).safeParse(p);
          if (!parsed.success) { invalid.push(i); continue; }
          rows.push({
            platform: String(p.platform),
            post_url: String(p.post_url),
            external_id: String(p.external_id),
            author_handle_hash: p.author_handle ? await hashAuthor(String(p.author_handle)) : null,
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
        for (const r of inserted.slice(0, 3)) {
          const result = await classifyPost(r.id);
          results.push({ post_id: r.id, ...result });
          if (!result.ok) break;
        }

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
