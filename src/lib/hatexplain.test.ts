import { describe, it, expect } from "vitest";
import { toReferenceRow, referenceBlock } from "./hatexplain";

describe("HateXplain references", () => {
  it("uses the 2-of-3 majority label and majority-marked words", () => {
    const r = toReferenceRow({ post_id: "p1", post_tokens: ["you", "vermin", "go"], annotators: [{ label: "hatespeech", target: ["Arab"] }, { label: "hatespeech", target: ["Arab"] }, { label: "normal", target: ["None"] }], rationales: [[0, 1, 0], [0, 1, 1]] });
    expect(r.majority_label).toBe("hatespeech"); expect(r.targets).toEqual(["Arab"]); expect(r.rationale_tokens).toEqual(["vermin"]);
  });
  it("marks three-way splits as undecided", () => {
    expect(toReferenceRow({ post_id: "p2", post_tokens: ["x"], annotators: [{ label: "hatespeech" }, { label: "offensive" }, { label: "normal" }] }).majority_label).toBe("undecided");
  });
  it("adds nothing to the prompt without references", () => expect(referenceBlock([])).toBe(""));
  it("includes the human verdict for each reference", () => {
    const b = referenceBlock([{ id: "a", text: "sample", majority_label: "offensive", targets: [], rationale_tokens: [] }]);
    expect(b).toContain("human verdict: offensive"); expect(b).toContain("sample");
  });
});
