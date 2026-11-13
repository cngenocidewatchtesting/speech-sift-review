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
