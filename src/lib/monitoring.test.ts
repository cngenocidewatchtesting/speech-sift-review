import { describe, expect, it } from "vitest";
import { classificationSchema, DEFAULT_SETTINGS, isExpiredRejection, matchedPhrases, MONITOR_LABELS } from "./monitoring";

describe("monitoring rules", () => {
  it("uses the six requested labels", () => {
    expect([...MONITOR_LABELS]).toEqual(["incitement_to_genocide", "violent_threat", "dehumanization", "hate_speech", "genocide_denial_or_glorification", "not_violating"]);
  });
  it("limits confidence to zero through one", () => {
    const result = { label: "hate_speech", confidence: 1, target_group: null, short_reason: "Reason.", is_counter_speech_or_reporting: false };
    expect(classificationSchema.safeParse(result).success).toBe(true);
    expect(classificationSchema.safeParse({ ...result, confidence: 1.01 }).success).toBe(false);
    expect(classificationSchema.safeParse({ ...result, confidence: -0.01 }).success).toBe(false);
  });
  it("does not flag counter speech and reporting", () => {
    const result = { label: "not_violating", confidence: 0.8, target_group: null, short_reason: "Reporting.", is_counter_speech_or_reporting: true };
    expect(classificationSchema.safeParse(result).success).toBe(true);
    expect(classificationSchema.safeParse({ ...result, label: "hate_speech" }).success).toBe(false);
  });
  it("defaults to deleting rejected posts after 30 days", () => {
    const now = new Date("2026-10-21T12:00:00Z");
    expect(DEFAULT_SETTINGS.rejected_retention_days).toBe(30);
    expect(isExpiredRejection("rejected", "2026-09-21T12:00:00Z", now)).toBe(true);
    expect(isExpiredRejection("rejected", "2026-09-21T12:00:01Z", now)).toBe(false);
    expect(isExpiredRejection("confirmed", "2026-09-01T12:00:00Z", now)).toBe(false);
    expect(isExpiredRejection("escalated", "2026-09-01T12:00:00Z", now)).toBe(false);
  });
  it("retains distinct matched phrases in the matching language", () => {
    expect(matchedPhrases("Example WORD", [{ phrase: "word", language: "en" }, { phrase: "word", language: "en" }, { phrase: "Example", language: "sv" }], "en")).toEqual(["word"]);
  });
});