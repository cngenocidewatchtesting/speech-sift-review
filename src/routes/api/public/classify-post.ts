import { createFileRoute } from "@tanstack/react-router";
import { checkApiKey, classifyPost } from "@/lib/classify.server";
import { z } from "zod";

export const Route = createFileRoute("/api/public/classify-post")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await checkApiKey(request);
        if (denied) return denied;
        const body = z.object({ post_id: z.string().uuid() }).strict().safeParse(await request.json().catch(() => null));
        if (!body.success) return Response.json({ error: "Valid post_id required" }, { status: 400 });
        const r = await classifyPost(body.data.post_id);
        return Response.json(r, { status: r.ok ? 200 : r.status ?? 502 });
      },
    },
  },
});
