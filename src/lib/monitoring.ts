import { z } from "zod";
import type { Category } from "./labels";

export const MONITOR_LABELS = ["incitement_to_genocide", "violent_threat", "dehumanization", "hate_speech", "genocide_denial_or_glorification", "not_violating"] as const;
export type MonitorLabel = (typeof MONITOR_LABELS)[number];
export const MONITOR_LABEL: Record<MonitorLabel, string> = {
  incitement_to_genocide: "Incitement to genocide",
  violent_threat: "Violent threat",
  dehumanization: "Dehumanization",
  hate_speech: "Hate speech",
  genocide_denial_or_glorification: "Genocide denial / glorification",
  not_violating: "Not violating",
};
export const classificationSchema = z.object({
  label: z.enum(MONITOR_LABELS), confidence: z.number().min(0).max(1),
  target_group: z.string().trim().max(200).nullable(),
  short_reason: z.string().trim().min(1).max(1000),
  is_counter_speech_or_reporting: z.boolean(),
}).strict().superRefine((value, context) => {
  if (value.is_counter_speech_or_reporting && value.label !== "not_violating") {
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Counter-speech or reporting must be not_violating" });
  }
});
export type MonitorClassification = z.infer<typeof classificationSchema>;
export const watchlistSchema = z.object({
  phrase: z.string().trim().min(1).max(200),
  language: z.string().trim().min(2).max(35).regex(/^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$/, "Use a language code such as en or sv"),
  category: z.enum(MONITOR_LABELS), enabled: z.boolean(),
});
export const settingsSchema = z.object({
  bluesky_enabled: z.boolean(), reddit_enabled: z.boolean(), retention_enabled: z.boolean(),
  rejected_retention_days: z.number().int().min(1).max(365),
});
export const DEFAULT_SETTINGS = { bluesky_enabled: true, reddit_enabled: false, retention_enabled: true, rejected_retention_days: 30 };
export function legacyCategory(label: MonitorLabel): Category {
  if (label === "not_violating") return "none";
  if (label === "incitement_to_genocide") return "genocide_incitement";
  if (label === "genocide_denial_or_glorification") return "genocide_denial_glorification";
  return "hate_speech";
}
export function monitorLabel(label: string | null | undefined, category?: Category | null): string {
  if (label && label in MONITOR_LABEL) return MONITOR_LABEL[label as MonitorLabel];
  if (category === "genocide_support") return "Genocide support";
  if (category === "genocide_incitement") return MONITOR_LABEL.incitement_to_genocide;
  if (category === "genocide_denial_glorification") return MONITOR_LABEL.genocide_denial_or_glorification;
  if (category === "hate_speech") return MONITOR_LABEL.hate_speech;
  return MONITOR_LABEL.not_violating;
}
export function isExpiredRejection(status: string, rejectedAt: string | null, now: Date, days = 30) {
  return status === "rejected" && rejectedAt !== null && Date.parse(rejectedAt) <= now.getTime() - days * 86_400_000;
}
export function matchedPhrases(text: string, phrases: { phrase: string; language: string }[], language?: string | null) {
  return [...new Set(phrases.filter(p => (!language || p.language.split("-")[0] === language.split("-")[0]) && text.toLocaleLowerCase().includes(p.phrase.toLocaleLowerCase())).map(p => p.phrase))];
}