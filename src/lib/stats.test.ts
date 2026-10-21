import { describe, expect, it } from "vitest";
import { agrees, agreementBy, toCsv } from "./stats";

describe("agreement", () => {
  it("confirm with same category agrees", () => {
    expect(agrees({ aiCategory: "hate_speech", decision: "confirm", finalCategory: "hate_speech" })).toBe(true);
  });
  it("confirm with different category disagrees", () => {
    expect(agrees({ aiCategory: "hate_speech", decision: "confirm", finalCategory: "genocide_support" })).toBe(false);
  });
  it("reject of flagged post disagrees", () => {
    expect(agrees({ aiCategory: "hate_speech", decision: "reject", finalCategory: null })).toBe(false);
  });
  it("unsure excluded", () => {
    const r = agreementBy(
      [
        { aiCategory: "hate_speech" as const, decision: "unsure" as const, finalCategory: null, lang: "en" },
        { aiCategory: "hate_speech" as const, decision: "confirm" as const, finalCategory: "hate_speech" as const, lang: "en" },
      ],
      (x) => x.lang,
    );
    expect(r[0]).toMatchObject({ key: "en", total: 1, agree: 1, rate: 1 });
  });
});

describe("csv", () => {
  it("neutralizes spreadsheet formulas", () => {
    expect(toCsv([{ a: "=1+1" }, { a: "+1" }, { a: "@command" }])).toBe("a\n'=1+1\n'+1\n'@command");
  });
  it("escapes commas and quotes", () => {
    expect(toCsv([{ a: 'x,"y"' }])).toBe('a\n"x,""y"""');
  });
});
