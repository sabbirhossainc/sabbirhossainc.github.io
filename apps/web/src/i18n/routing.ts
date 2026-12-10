import { defineRouting } from "next-intl/routing";

/**
 * English lives at "/", Bangla at "/bn" (D42, D45). The URL alone decides the
 * language, so every page stays cacheable and crawlable:
 * - no detection: never redirect on Accept-Language (a client hint bar offers it);
 * - no automatic Link header: SeoBuilder writes hreflang only where a translation exists;
 * - no automatic cookie: only the language switcher writes NEXT_LOCALE.
 */
export const routing = defineRouting({
  locales: ["en", "bn"],
  defaultLocale: "en",
  localePrefix: "as-needed",
  localeDetection: false,
  alternateLinks: false,
  localeCookie: false,
});

export type AppLocale = (typeof routing.locales)[number];
export const LOCALE_COOKIE = "NEXT_LOCALE";
