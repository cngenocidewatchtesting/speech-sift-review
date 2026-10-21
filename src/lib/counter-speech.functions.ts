import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const analyzeCounterSpeech = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ postId: z.string().uuid().optional(), text: z.string().trim().min(1).max(20000).optional(), context: z.string().max(20000).optional(), source: z.enum(["manual", "bluesky", "reddit", "mastodon"]).default("manual"), url: z.union([z.literal(""), z.string().url().max(2048).refine(v => /^https?:\/\//i.test(v), "Use an http or https link")]).optional() }).refine(d => Boolean(d.postId || d.text), "Paste a post"))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("is_staff", { _user_id: context.userId });
    if (role.error || !role.data) throw new Error("Reviewer access required");
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { classifyPost } = await import("./classify.server");
    let id = data.postId;
    if (!id) {
      const pause = await db.from("collection_jobs").select("paused,message").eq("name", "classifier").maybeSingle();
      if (pause.error) throw pause.error;
      if (pause.data?.paused) throw new Error(pause.data.message ?? "Analysis is paused");
      const inserted = await db.from("posts").insert({ platform: data.source, external_id: crypto.randomUUID(), post_url: data.url || "", text: data.text ?? "", parent_text: data.context || null }).select("id").single();
      if (inserted.error) throw inserted.error;
      id = inserted.data.id;
    }
    const result = await classifyPost(id);
    if (!result.ok) throw new Error(result.error ?? "Analysis failed");
    const analysis = await context.supabase.from("analyses").select("*, posts(*)").eq("post_id", id).single();
    if (analysis.error) throw analysis.error;
    return analysis.data;
  });