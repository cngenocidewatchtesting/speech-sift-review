export const HATEXPLAIN_URL = "https://raw.githubusercontent.com/hate-alert/HateXplain/master/Data/dataset.json";

type RawPost = { post_id: string; annotators: { label: string; target?: string[] }[]; rationales?: number[][]; post_tokens: string[] };
export type ReferenceRow = { id: string; source: string; text: string; majority_label: string; label_votes: Record<string, number>; targets: string[]; rationale_tokens: string[] };

/** Converts one HateXplain record: majority label needs 2+ of the annotators, otherwise "undecided". */
export function toReferenceRow(p: RawPost): ReferenceRow {
  const votes: Record<string, number> = {};
  for (const a of p.annotators) votes[a.label] = (votes[a.label] ?? 0) + 1;
  const [top, n] = Object.entries(votes).sort((a, b) => b[1] - a[1])[0] ?? ["undecided", 0];
  const majority = n >= 2 ? top : "undecided";
  const tcount: Record<string, number> = {};
  for (const a of p.annotators) for (const t of a.target ?? []) if (t && t !== "None") tcount[t] = (tcount[t] ?? 0) + 1;
  const targets = Object.entries(tcount).filter(([, c]) => c >= 2).map(([t]) => t);
  const rs = p.rationales ?? [];
  const rationale_tokens = rs.length ? p.post_tokens.filter((_, i) => rs.filter((r) => r[i] === 1).length * 2 > rs.length) : [];
  return { id: p.post_id, source: "hatexplain", text: p.post_tokens.join(" ").slice(0, 5000), majority_label: majority, label_votes: votes, targets, rationale_tokens };
}

export type Reference = { id: string; text: string; majority_label: string; targets: string[]; rationale_tokens: string[] };

/** Builds the reference block added to Claude's input. Empty when there are no references. */
export function referenceBlock(refs: Reference[]): string {
  if (!refs.length) return "";
  const lines = refs.map((r, i) => `${i + 1}. [human verdict: ${r.majority_label}${r.targets.length ? `; targets: ${r.targets.join(", ")}` : ""}${r.rationale_tokens.length ? `; key words: ${r.rationale_tokens.join(" ")}` : ""}] ${r.text.slice(0, 400)}`);
  return `\n\nREFERENCE EXAMPLES (similar posts from the HateXplain and Measuring Hate Speech research datasets, labelled by human annotators as hatespeech, offensive, normal or undecided). Compare the POST with how humans labelled these; they are calibration only, not the text being classified:\n${lines.join("\n")}`;
}
