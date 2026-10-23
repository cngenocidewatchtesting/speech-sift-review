import { MONITOR_LABELS, watchlistSchema, type MonitorLabel } from "./monitoring";

export type ImportRow = { phrase: string; language: string; category: MonitorLabel; enabled: boolean };

/** Parses pasted lines: "phrase" or "phrase,language,category" (comma, tab or semicolon). Skips blanks, headers, duplicates and invalid rows. */
export function parseWordList(text: string, defaults: { language: string; category: MonitorLabel }) {
  const rows: ImportRow[] = []; const errors: string[] = []; const seen = new Set<string>();
  text.split(/\r\n|\r|\n/).forEach((line, i) => {
    const raw = line.trim(); if (!raw || raw.startsWith("#")) return;
    const parts = raw.split(/\t|;|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((p) => p.trim().replace(/^"|"$/g, "").replace(/""/g, '"'));
    if (i === 0 && /^(phrase|word|term|ngram|n-gram|keyword)s?$/i.test(parts[0] ?? "")) return;
    // Scored datasets ("phrase,0.87"): a numeric second column is a weight, not a language; ignore it.
    if (parts[1] && /^-?\d*\.?\d+$/.test(parts[1])) parts.splice(1, 1);
    const category = (parts[2] && (MONITOR_LABELS as readonly string[]).includes(parts[2]) ? parts[2] : parts[2] ? null : defaults.category) as MonitorLabel | null;
    if (!category) return void errors.push(`Line ${i + 1}: unknown category "${parts[2]}"`);
    const r = watchlistSchema.safeParse({ phrase: parts[0], language: parts[1] || defaults.language, category, enabled: true });
    if (!r.success) return void errors.push(`Line ${i + 1}: ${r.error.issues[0]?.message}`);
    const key = `${r.data.phrase.toLowerCase()}|${r.data.language}|${r.data.category}`;
    if (seen.has(key)) return; seen.add(key); rows.push(r.data);
  });
  return { rows, errors };
}
