import { describe, expect, it } from "vitest";
import { parseClassification, parseMonitorClassification, callClaude, ClassificationError } from "./classify.server";
import { vi, afterEach } from "vitest";

const ok = { category: "hate_speech", target_group: "Group A", severity: 2, context_type: "original", confidence: 0.7, rationale: "x." };

describe("parseClassification", () => {
  it("strips code fences", () => {
    expect(parseClassification("```json\n" + JSON.stringify(ok) + "\n```").category).toBe("hate_speech");
  });
  it("rejects unknown category", () => {
    expect(() => parseClassification(JSON.stringify({ ...ok, category: "spam" }))).toThrow();
  });
  it("rejects severity 5", () => {
    expect(() => parseClassification(JSON.stringify({ ...ok, severity: 5 }))).toThrow();
  });
  it("rejects confidence above 1", () => {
    expect(() => parseClassification(JSON.stringify({ ...ok, confidence: 1.2 }))).toThrow();
  });
});

describe("monitor classifier", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  it("parses the requested fields with code fences", () => {
    const result = { label: "dehumanization", confidence: 0.7, target_group: "Group A", short_reason: "Reason.", is_counter_speech_or_reporting: false };
    expect(parseMonitorClassification("```json\n" + JSON.stringify(result) + "\n```")).toEqual(result);
  });
  it("consumes separated metadata and split text SSE frames", async () => {
    vi.stubEnv("LOVABLE_API_KEY", "test-key");
    const frames = ["event: message_start\ndata: {\"type\":\"message_start\"}\n\n", "data: {\"type\":\"ping\"}\n\n", "data: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"thinking_delta\",\"thinking\":\"hidden\"}}\n\n", "data: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"text_delta\",\"text\":\"result\"}}\n\n", "data: {\"type\":\"message_delta\",\"delta\":{\"stop_reason\":\"end_turn\"}}\n\n", "data: {\"type\":\"message_stop\"}\n\n"];
    const bytes = new TextEncoder();
    const chunks = frames.flatMap(f => [f.slice(0, 13), f.slice(13)]);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(new ReadableStream({ pull(c) { const chunk = chunks.shift(); if (chunk === undefined) c.close(); else c.enqueue(bytes.encode(chunk)); } }))));
    expect(await callClaude("Neutral fixture")).toBe("result");
  });
  it("preserves a denial without retrying", async () => {
    vi.stubEnv("LOVABLE_API_KEY", "test-key");
    const mocked = vi.fn().mockResolvedValue(Response.json({ error: { type: "permission_error", message: "Access denied" } }, { status: 403 }));
    vi.stubGlobal("fetch", mocked);
    await expect(callClaude("Neutral fixture")).rejects.toMatchObject({ status: 403, pauseKind: "provider_denial", message: "Access denied" });
    expect(mocked).toHaveBeenCalledTimes(1);
  });
});
