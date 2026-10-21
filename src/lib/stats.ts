import type { Category } from "./labels";

export type AgreementInput = {
  aiCategory: Category;
  decision: "confirm" | "reject" | "unsure";
  finalCategory: Category | null;
  aiLabel?: string | null;
  finalLabel?: string | null;
};

/**
 * AI and reviewer agree when the reviewer confirms with the same category the AI chose,
 * or rejects a post the AI labelled "none". "Unsure" reviews are excluded (null).
 */
export function agrees(r: AgreementInput): boolean | null {
  if (r.decision === "unsure") return null;
  if (r.decision === "confirm") return r.aiLabel && r.finalLabel ? r.aiLabel === r.finalLabel : r.finalCategory === r.aiCategory;
  return r.aiLabel ? r.aiLabel === "not_violating" : r.aiCategory === "none";
}

export function agreementBy<T extends AgreementInput>(rows: T[], key: (r: T) => string) {
  const map = new Map<string, { agree: number; total: number }>();
  for (const r of rows) {
    const a = agrees(r);
    if (a === null) continue;
    const k = key(r) || "unknown";
    const m = map.get(k) ?? { agree: 0, total: 0 };
    m.total++;
    if (a) m.agree++;
    map.set(k, m);
  }
  return [...map.entries()]
    .map(([k, v]) => ({ key: k, ...v, rate: v.total ? v.agree / v.total : 0 }))
    .sort((a, b) => a.rate - b.rate);
}

export function countBy<T>(rows: T[], key: (r: T) => string) {
  const map = new Map<string, number>();
  for (const r of rows) map.set(key(r) || "unknown", (map.get(key(r) || "unknown") ?? 0) + 1);
  return [...map.entries()].map(([k, n]) => ({ key: k, n })).sort((a, b) => b.n - a.n);
}

export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const first = rows[0];
  if (!first) return "";
  const cols = Object.keys(first);
  const esc = (v: unknown) => {
    const raw = v == null ? "" : String(v);
    const s = /^[=+@\-\t\r]/.test(raw) ? `'${raw}` : raw;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}
