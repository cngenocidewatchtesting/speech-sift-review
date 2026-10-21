import type { LibraryRow } from "./library";
import { monitorLabel } from "./monitoring";
import { DISCLAIMER } from "./labels";
import { toCsv } from "./stats";
export function exportRows(rows: LibraryRow[]) {
  return rows.filter(r => r.status !== "withdrawn" && r.posts && r.reviews).map(r => ({
    platform: r.posts?.platform, post_id: r.posts?.external_id, post_url: r.posts?.post_url,
    posted_at: r.posts?.posted_at, text: r.posts?.text, parent_text: r.posts?.parent_text ?? "",
    matched_phrases: r.posts?.matched_phrases.join("; "), category: monitorLabel(r.reviews?.final_label, r.reviews?.final_category),
    target_group: r.reviews?.final_target_group ?? "", confirmed_at: r.reviews?.reviewed_at, reviewer_rationale: r.reviews?.notes,
  }));
}
export function libraryCsv(rows: LibraryRow[]) { return toCsv(exportRows(rows)); }
export function platformReport(rows: LibraryRow[], platform: string) {
  const evidence = exportRows(rows.filter(r => r.posts?.platform === platform));
  return [`Speech Review Library — ${platform} trust-and-safety report`, `Prepared: ${new Date().toISOString()}`, DISCLAIMER,
    `Confirmed candidates: ${evidence.length}`, "", ...evidence.flatMap((r,i) => [
      `${i + 1}. ${r.category}`, `URL: ${r.post_url}`, `Platform post ID: ${r.post_id}`, `Posted: ${r.posted_at ?? "Unknown"}`, `Target group: ${r.target_group || "Unspecified"}`, `Matched phrases: ${r.matched_phrases || "None recorded"}`, `Post: ${r.text}`, `Thread context: ${r.parent_text || "None available"}`, `Reviewer rationale: ${r.reviewer_rationale}`, `Confirmed: ${r.confirmed_at}`, "",
    ])].join("\n");
}
export function downloadFile(content: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}