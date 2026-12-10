/** Pure status rules; see translation.ts for how they are fed. */
export type TranslationStatus = "done" | "review" | "outdated" | "missing";
export const STATUS_LABEL: Record<TranslationStatus, string> = {
  done: "Done",
  review: "Needs review",
  outdated: "Outdated",
  missing: "Missing",
};

const OUTDATED_AFTER_MS = 60_000;

export type Row = { id: string; locale: string; updatedAt: Date };

export function statusOf(
  en: Row | undefined,
  bn: Row | undefined,
  skimmedAt: number | null,
): TranslationStatus {
  if (!bn) return "missing";
  if (en && en.updatedAt.getTime() - bn.updatedAt.getTime() > OUTDATED_AFTER_MS) return "outdated";
  if (skimmedAt === null) return "review";
  return "done";
}
