import { describe, it, expect } from "vitest";
import { buildTrend, regionFor, weekStart } from "./trends";
describe("trends", () => {
  it("infers region from language", () => { expect(regionFor("sv")).toBe("Nordics"); expect(regionFor("en-US")).toBe("English-speaking"); expect(regionFor("xx")).toBe("Other / unknown"); });
  it("buckets by Monday week", () => { expect(weekStart("2026-11-13T10:00:00Z")).toBe("2026-11-09"); });
  it("counts incitement per group", () => {
    const t = buildTrend([{ created_at: "2026-11-13T00:00:00Z", category: "incitement", target_group: "jews", language: "en" }, { created_at: "2026-11-02T00:00:00Z", category: "slur", target_group: "Jews", language: "en" }]);
    expect(t.groups[0]).toMatchObject({ group: "Jews", total: 2, incitement: 1 });
    expect(t.weeks).toEqual(["2026-11-02", "2026-11-09"]);
  });
});
import { periodChange, formatChange, collectedPeriodChange, type CollectedTrendCounts } from "./trends";
describe("collected history aggregates", () => {
  const rows: CollectedTrendCounts[] = [
    { language: "en", total: 160000, week_current: 20, week_previous: 10, month_current: 60, month_previous: 30, year_current: 160000, year_previous: 0 },
    { language: "sv", total: 2000, week_current: 10, week_previous: 10, month_current: 40, month_previous: 50, year_current: 2000, year_previous: 0 },
  ];
  it("sums weekly post counts rather than language bucket counts", () => {
    expect(collectedPeriodChange(rows, "week")).toEqual({ current: 30, previous: 20, rate: 0.5 });
  });
  it("uses month counts for the monthly increase or decrease", () => {
    expect(collectedPeriodChange(rows, "month")).toEqual({ current: 100, previous: 80, rate: 0.25 });
  });
  it("keeps all available yearly history with no earlier year", () => {
    expect(collectedPeriodChange(rows, "year")).toEqual({ current: 162000, previous: 0, rate: null });
  });
  it("filters collected counts by the same inferred region as flagged posts", () => {
    expect(collectedPeriodChange(rows, "month", "Nordics")).toEqual({ current: 40, previous: 50, rate: -0.2 });
  });
});
describe("period change", () => {
  const now = new Date("2026-11-13T00:00:00Z");
  it("week rate compares last 7 days with the 7 before", () => {
    const c = periodChange(["2026-11-12T00:00:00Z", "2026-11-11T00:00:00Z", "2026-11-04T00:00:00Z"], "week", now);
    expect(c).toEqual({ current: 2, previous: 1, rate: 1 });
    expect(formatChange(c)).toBe("▲ +100%");
  });
  it("year with no earlier data reports no data", () => {
    expect(formatChange(periodChange([], "year", now))).toBe("no data yet");
  });
});
