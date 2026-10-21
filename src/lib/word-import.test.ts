import { describe, it, expect } from "vitest";
import { parseWordList } from "./word-import";
const d = { language: "en", category: "hate_speech" as const };
describe("parseWordList", () => {
  it("uses defaults for plain words", () => expect(parseWordList("vermin\nsubhuman", d).rows).toEqual([{ phrase: "vermin", language: "en", category: "hate_speech", enabled: true }, { phrase: "subhuman", language: "en", category: "hate_speech", enabled: true }]));
  it("reads language and category columns", () => expect(parseWordList("phrase,language,category\nohyra,sv,dehumanization", d).rows[0]).toEqual({ phrase: "ohyra", language: "sv", category: "dehumanization", enabled: true }));
  it("drops duplicates", () => expect(parseWordList("Vermin\nvermin", d).rows).toHaveLength(1));
  it("reports unknown categories", () => expect(parseWordList("x,en,rude", d).errors).toHaveLength(1));
});
