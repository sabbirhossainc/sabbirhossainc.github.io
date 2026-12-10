export const LOCALES = ["en", "bn"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const isLocale = (v: unknown): v is Locale =>
  typeof v === "string" && (LOCALES as readonly string[]).includes(v);

/**
 * A record read for `requested`, built from the `locale` translation. When no
 * visible translation exists for `requested`, English is used and `fallback`
 * is true, so pages can mark it (noindex, lang="en") (D44).
 */
export type Localized<T> = T & { locale: Locale; requested: Locale; fallback: boolean };

/**
 * Picks the translation for `requested`, else English. Returns null when
 * neither exists, or when the chosen one is hidden and hidden rows are not wanted.
 */
export function pickTranslation<R extends { locale: Locale; visible: boolean }>(
  rows: readonly R[],
  requested: Locale,
  includeHidden = false,
): { row: R; fallback: boolean } | null {
  const usable = (r: R | undefined) => (r && (includeHidden || r.visible) ? r : undefined);
  const own = usable(rows.find((r) => r.locale === requested));
  if (own) return { row: own, fallback: false };
  const en = usable(rows.find((r) => r.locale === DEFAULT_LOCALE));
  return en ? { row: en, fallback: requested !== DEFAULT_LOCALE } : null;
}

/** Admin reads: as pickTranslation with hidden rows, else any translation at all. */
export function pickForAdmin<R extends { locale: Locale; visible: boolean }>(
  rows: readonly R[],
  requested: Locale,
): { row: R; fallback: boolean } | null {
  const p = pickTranslation(rows, requested, true);
  if (p) return p;
  const any = rows[0];
  return any ? { row: any, fallback: true } : null;
}

/** Merges a base row with its chosen translation. */
export function localize<B extends object, T extends object>(
  base: B,
  picked: { row: T & { locale: Locale }; fallback: boolean },
  requested: Locale,
): Localized<B & Omit<T, "locale" | "visible">> {
  const { locale, visible: _v, ...text } = picked.row as T & { locale: Locale; visible?: boolean };
  return {
    ...base,
    ...(text as Omit<T, "locale" | "visible">),
    locale,
    requested,
    fallback: picked.fallback,
  };
}
