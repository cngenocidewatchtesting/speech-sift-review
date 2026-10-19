import { CATEGORIES } from "./labels";

const CONTEXT_TYPES = ["original", "quote", "news_reporting", "counter_speech", "satire", "unclear"] as const;
export const CLASSIFIER_MODEL = "anthropic/claude-sonnet-5";

export const SYSTEM_PROMPT = `You are a careful content classifier supporting trained human reviewers. Classify the POST (using the PARENT thread text only as context) against these definitions:
- hate_speech: attacks or dehumanizes people based on protected characteristics (e.g. ethnicity, religion, nationality, race, gender, sexual orientation, disability).
- genocide_incitement: calls for destroying a group, in whole or in part.
- genocide_support: endorsing or celebrating acts of genocide or the destruction of a group.
- genocide_denial_glorification: denying, minimizing or glorifying a recognized genocide.
- none: none of the above.

Context matters. Quotes, news reporting, counter-speech and satire must NOT be flagged as violations: use category "none" and set context_type to "quote", "news_reporting", "counter_speech" or "satire". Use "original" for the author's own speech and "unclear" when you cannot tell.
When unsure, lower your confidence rather than guess.

Respond with JSON only, no prose, no code fences, in exactly this shape:
{"category": one of ${CATEGORIES.map((c) => `"${c}"`).join(", ")},
 "target_group": string or null,
 "severity": integer 1-4 (1 = mild, 4 = most severe; use 1 for "none"),
 "context_type": one of ${CONTEXT_TYPES.map((c) => `"${c}"`).join(", ")},
 "confidence": number between 0 and 1,
 "rationale": at most 2 sentences}`;

export type Classification = {
  category: (typeof CATEGORIES)[number];
  target_group: string | null;
  severity: number;
  context_type: (typeof CONTEXT_TYPES)[number];
  confidence: number;
  rationale: string;
};

/** Strips code fences, parses and validates the model output. Throws on anything invalid. */
export function parseClassification(raw: string): Classification {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const o = JSON.parse(cleaned) as { category?: unknown; context_type?: unknown; severity?: unknown; confidence?: unknown; rationale?: unknown; target_group?: unknown };
  if (!CATEGORIES.includes(o.category as never)) throw new Error(`invalid category: ${String(o.category)}`);
  if (!CONTEXT_TYPES.includes(o.context_type as never)) throw new Error(`invalid context_type: ${String(o.context_type)}`);
  const severity = Number(o.severity);
  if (!Number.isInteger(severity) || severity < 1 || severity > 4) throw new Error("invalid severity");
  const confidence = Number(o.confidence);
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) throw new Error("invalid confidence");
  if (typeof o.rationale !== "string" || !o.rationale.trim()) throw new Error("missing rationale");
  const tg = o.target_group;
  if (tg != null && typeof tg !== "string") throw new Error("invalid target_group");
  return {
    category: o.category as Classification["category"],
    target_group: tg && String(tg).trim() ? String(tg).trim() : null,
    severity,
    context_type: o.context_type as Classification["context_type"],
    confidence,
    rationale: o.rationale.trim(),
  };
}

async function callClaude(userText: string): Promise<string> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("LOVABLE_API_KEY is not configured");
  const res = await fetch("https://ai.gateway.lovable.dev/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
      "X-Lovable-AIG-SDK": "fetch",
    },
    body: JSON.stringify({
      model: CLASSIFIER_MODEL,
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userText }],
      stream: true,
    }),
  });
  if (!res.ok || !res.body) throw new Error(`AI gateway ${res.status}: ${(await res.text()).slice(0, 300)}`);

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "", text = "", stop: string | null = null;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const frame = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const line = frame.split("\n").find((l) => l.startsWith("data:"));
      if (!line) continue;
      const ev = JSON.parse(line.slice(5).trim());
      if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta") text += ev.delta.text;
      if (ev.type === "message_delta" && ev.delta?.stop_reason) stop = ev.delta.stop_reason;
      if (ev.type === "error") throw new Error(`AI stream error: ${ev.error?.message ?? "unknown"}`);
    }
  }
  if (stop === "refusal") throw new Error("model refused to classify");
  return text;
}

/** Classifies one post and saves the result. On any failure logs and leaves the post unclassified. */
export async function classifyPost(postId: string): Promise<{ ok: boolean; error?: string }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  try {
    const { data: post, error } = await supabaseAdmin
      .from("posts")
      .select("id, text, parent_text, language, platform")
      .eq("id", postId)
      .single();
    if (error || !post) throw new Error(`post not found: ${postId}`);
    const input = `PLATFORM: ${post.platform}\nLANGUAGE: ${post.language ?? "unknown"}\n\nPARENT:\n${post.parent_text ?? "(none)"}\n\nPOST:\n${post.text}`;
    const c = parseClassification(await callClaude(input));
    const ins = await supabaseAdmin.from("ai_classifications").insert({ post_id: post.id, model: CLASSIFIER_MODEL, ...c });
    if (ins.error) throw ins.error;
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error(`[classify-post] failed for ${postId}: ${msg}`);
    return { ok: false, error: msg };
  }
}

export function checkApiKey(request: Request): Response | null {
  const expected = process.env["INGEST_API_KEY"];
  const got = request.headers.get("x-api-key");
  if (!expected) return Response.json({ error: "Server not configured" }, { status: 500 });
  if (!got || got.length !== expected.length) return Response.json({ error: "Unauthorized" }, { status: 401 });
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0 ? null : Response.json({ error: "Unauthorized" }, { status: 401 });
}
