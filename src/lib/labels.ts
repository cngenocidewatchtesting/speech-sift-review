export const CATEGORIES = [
  "none",
  "hate_speech",
  "genocide_incitement",
  "genocide_support",
  "genocide_denial_glorification",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABEL: Record<Category, string> = {
  none: "None",
  hate_speech: "Hate speech",
  genocide_incitement: "Genocide incitement",
  genocide_support: "Genocide support",
  genocide_denial_glorification: "Genocide denial / glorification",
};

export const DISCLAIMER =
  "Entries are flagged candidates for platform review, not legal determinations.";

export const BREAK_EVERY = 25;
