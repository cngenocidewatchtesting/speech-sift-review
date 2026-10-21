import { describe, expect, it } from "vitest";
import { parseCounterAnalysis } from "./counter-speech";
const base = { language: "en", is_hate_speech: true, category: "stereotyping", target_group: "Group", severity: 3, context_note: "Original claim", action: "reply", action_reason: "Bystanders may benefit", reply_strategy: "question", draft_reply: "Could this vary between individuals?" };
describe("counter-speech safety", () => {
  it("supports severity 5", () => expect(parseCounterAnalysis(JSON.stringify({ ...base, severity: 5 })).severity).toBe(5));
  it("rejects severity 6", () => expect(() => parseCounterAnalysis(JSON.stringify({ ...base, severity: 6 }))).toThrow());
  it("clears drafts for escalation", () => expect(parseCounterAnalysis(JSON.stringify({ ...base, action: "escalate" })).draft_reply).toBeNull());
  it("clears drafts for skip", () => expect(parseCounterAnalysis(JSON.stringify({ ...base, action: "skip" })).draft_reply).toBeNull());
  it("escalates genocide support without a reply", () => expect(parseCounterAnalysis(JSON.stringify({ ...base, category: "genocide_support" }))).toMatchObject({ action: "escalate", draft_reply: null }));
  it("escalates incitement without a reply", () => expect(parseCounterAnalysis(JSON.stringify({ ...base, category: "incitement" }))).toMatchObject({ action: "escalate", draft_reply: null }));
  it("skips non-hate speech", () => expect(parseCounterAnalysis(JSON.stringify({ ...base, is_hate_speech: false, category: "none" }))).toMatchObject({ action: "skip", draft_reply: null }));
});