import { describe, it, expect } from "vitest";
import { parseWordList } from "./word-import";
const d = { language: "en", category: "hate_speech" as const };
describe("parseWordList", () => {
  it("uses defaults for plain words", () => expect(parseWordList("vermin\nsubhuman", d).rows).toEqual([{ phrase: "vermin", language: "en", category: "hate_speech", enabled: true }, { phrase: "subhuman", language: "en", category: "hate_speech", enabled: true }]));
  it("reads language and category columns", () => expect(parseWordList("phrase,language,category\nohyra,sv,dehumanization", d).rows[0]).toEqual({ phrase: "ohyra", language: "sv", category: "dehumanization", enabled: true }));
  it("drops duplicates", () => expect(parseWordList("Vermin\nvermin", d).rows).toHaveLength(1));
  it("reports unknown categories", () => expect(parseWordList("x,en,rude", d).errors).toHaveLength(1));
});
import { readFileSync } from "node:fs";
describe("scored n-gram datasets", () => {
  it("splits old Mac line endings", () => expect(parseWordList("a\rb\rc", d).rows).toHaveLength(3));
  it("skips an ngram header", () => expect(parseWordList("ngram,prophate\nvermin,0.5", d).rows.map(r => r.phrase)).toEqual(["vermin"]));
  it("ignores a numeric score column", () => expect(parseWordList("allah akbar,0.87", d).rows[0]).toEqual({ phrase: "allah akbar", language: "en", category: "hate_speech", enabled: true }));
  it("imports all 177 phrases from the uploaded dataset", () => {
    const r = parseWordList(readFileSync(new URL("./fixtures/refined_ngram_dict.csv", import.meta.url), "utf8"), d);
    expect(r.errors).toEqual([]); expect(r.rows).toHaveLength(177);
  });
});
