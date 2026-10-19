import { createFileRoute } from "@tanstack/react-router";
import { checkApiKey, classifyPost } from "@/lib/classify.server";

export const Route = createFileRoute("/api/public/classify-post")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = checkApiKey(request);
        if (denied) return denied;
        const body = (await request.json().catch(() => null)) as { post_id?: unknown } | null;
        if (!body || typeof body.post_id !== "string") return Response.json({ error: "post_id required" }, { status: 400 });
        const r = await classifyPost(body.post_id);
        return Response.json(r, { status: r.ok ? 200 : 502 });
      },
    },
  },
});
