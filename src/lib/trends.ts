const REGION_BY_LANG: Record<string, string> = {
  en: "English-speaking", english: "English-speaking", sv: "Nordics", swedish: "Nordics", da: "Nordics", no: "Nordics", fi: "Nordics",
  de: "Western Europe", german: "Western Europe", fr: "Western Europe", french: "Western Europe", nl: "Western Europe", es: "Southern Europe & Latin America", spanish: "Southern Europe & Latin America",
  it: "Southern Europe & Latin America", pt: "Southern Europe & Latin America", portuguese: "Southern Europe & Latin America", pl: "Eastern Europe", ru: "Eastern Europe", russian: "Eastern Europe", uk: "Eastern Europe",
  ar: "Middle East & North Africa", arabic: "Middle East & North Africa", he: "Middle East & North Africa", hebrew: "Middle East & North Africa", fa: "Middle East & North Africa", tr: "Middle East & North Africa", turkish: "Middle East & North Africa",
  hi: "South Asia", hindi: "South Asia", ur: "South Asia", bn: "South Asia", zh: "East Asia", ja: "East Asia", ko: "East Asia", am: "Sub-Saharan Africa", sw: "Sub-Saharan Africa", rw: "Sub-Saharan Africa",
};
/** Region is inferred from the post's language — posts carry no location data. */
export function regionFor(language: string | null | undefined) {
  const k = (language ?? "").trim().toLowerCase();
  return REGION_BY_LANG[k] ?? REGION_BY_LANG[k.split(/[-_]/)[0] ?? ""] ?? "Other / unknown";
}
export const INCITEMENT = new Set(["incitement", "genocide_support"]);
export function weekStart(iso: string) {
  const d = new Date(iso); d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
export function normalizeGroup(g: string | null | undefined) {
  const s = (g ?? "").trim().toLowerCase();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Unspecified";
}
export type TrendRow = { created_at: string; category: string; target_group: string | null; language: string };
export function buildTrend(rows: TrendRow[]) {
  const weeks = [...new Set(rows.map((r) => weekStart(r.created_at)))].sort();
  const groups = new Map<string, { total: number; incitement: number; byWeek: Record<string, number> }>();
  for (const r of rows) {
    const g = normalizeGroup(r.target_group);
    const e = groups.get(g) ?? { total: 0, incitement: 0, byWeek: {} };
    e.total++; if (INCITEMENT.has(r.category)) e.incitement++;
    const w = weekStart(r.created_at); e.byWeek[w] = (e.byWeek[w] ?? 0) + 1;
    groups.set(g, e);
  }
  return { weeks, groups: [...groups.entries()].map(([group, v]) => ({ group, ...v })).sort((a, b) => b.total - a.total) };
}

export type Period = "week" | "month" | "year";
export type CollectedTrendCounts = {
  language: string | null;
  total: number;
  week_current: number;
  week_previous: number;
  month_current: number;
  month_previous: number;
  year_current: number;
  year_previous: number;
};
/** Sum database counts, rather than treating each language bucket as one post. */
export function collectedPeriodChange(rows: CollectedTrendCounts[], period: Period, region = "all") {
  let current = 0, previous = 0;
  for (const row of rows) {
    if (region !== "all" && regionFor(row.language) !== region) continue;
    current += row[`${period}_current`];
    previous += row[`${period}_previous`];
  }
  return { current, previous, rate: previous ? (current - previous) / previous : null };
}
const DAYS: Record<Period, number> = { week: 7, month: 30, year: 365 };
/** Compares the latest period (ending now) with the one before it. */
export function periodChange(dates: string[], period: Period, now = new Date()) {
  const span = DAYS[period] * 86400000, t = now.getTime();
  let current = 0, previous = 0;
  for (const d of dates) {
    const age = t - new Date(d).getTime();
    if (age < 0) continue;
    if (age < span) current++; else if (age < 2 * span) previous++;
  }
  const rate = previous ? (current - previous) / previous : null;
  return { current, previous, rate };
}
export function formatChange(c: { current: number; previous: number; rate: number | null }) {
  if (c.rate === null) return c.current ? `new (+${c.current})` : "no data yet";
  const pct = Math.round(c.rate * 100);
  return pct > 0 ? `▲ +${pct}%` : pct < 0 ? `▼ ${pct}%` : "no change";
}
