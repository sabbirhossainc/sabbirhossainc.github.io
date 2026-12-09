import type { Locale } from "@portfolio/contracts";

/** English lives at "/", Bangla at "/bn" (D44). */
export const localePath = (locale: Locale, href: string) =>
  locale === "en" ? href : `/${locale}${href === "/" ? "" : href}`;
