import { describe, expect, it } from "vitest";
import { parseClassification } from "./classify.server";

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
