import { describe, expect, it } from "vitest";
import { exportRows, platformReport } from "./reports";
import type { LibraryRow } from "./library";

function row(platform: string, status: LibraryRow["status"]): LibraryRow {
  return {
    id: `${platform}-${status}`, post_id: "post", review_id: "review", status, exported_at: null, export_batch_id: null, created_at: "2026-10-21T00:00:00Z",
    posts: { id: "post", platform, post_url: `https://example.org/${platform}`, external_id: "platform-id", text: "Evidence", parent_text: "Context", language: "en", matched_phrases: ["Evidence"], status: "confirmed", posted_at: "2026-10-20T00:00:00Z", collected_at: "2026-10-21T00:00:00Z", author_handle_hash: null, archive_url: null, rejected_at: null, classification_error: null },
    reviews: { id: "review", post_id: "post", reviewer_id: "reviewer-private", decision: "confirm", final_category: "hate_speech", final_label: "dehumanization", final_target_group: "Group A", final_severity: 2, notes: "Human rationale", reviewed_at: "2026-10-21T00:00:00Z" },
  };
}
describe("library reports", () => {
  it("excludes withdrawn entries and reviewer identity", () => {
    const output = exportRows([row("bluesky", "active"), row("reddit", "withdrawn")]);
    expect(output).toHaveLength(1);
    expect(output[0]?.platform).toBe("bluesky");
    expect(JSON.stringify(output)).not.toContain("reviewer-private");
  });
  it("exports only the selected platform with the specific confirmed label", () => {
    const output = platformReport([row("bluesky", "active"), row("reddit", "active")], "bluesky");
    expect(output).toContain("Confirmed candidates: 1");
    expect(output).toContain("https://example.org/bluesky");
    expect(output).not.toContain("https://example.org/reddit");
    expect(output).toContain("Dehumanization");
  });
});