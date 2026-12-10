"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { LOCALE_COOKIE } from "@/i18n/routing";
import { readAlternate } from "./use-alternate";

const YEAR = 60 * 60 * 24 * 365;

export function saveLocale(locale: string) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${YEAR}; SameSite=Lax`;
}

/** "/bn/blog/x" → "/blog/x"; "/bn" → "/". */
export const stripLocale = (path: string) => path.replace(/^\/bn(?=\/|$)/, "") || "/";

/** The nearest page that exists in Bangla, for a page with no translation. */
const parentOf = (path: string) => path.replace(/\/[^/]+\/?$/, "") || "/";

export const NOTE_KEY = "i18n-note";

/**
 * "EN · বাং": the same page in the other language, or the nearest Bangla parent
 * (with a note) when this page has no translation. Writes NEXT_LOCALE for a
 * year; it is the only thing that does (D47).
 */
export function LanguageSwitcher() {
  const t = useTranslations("Locale");
  const locale = useLocale();
  const path = usePathname();
  const router = useRouter();
  const plain = stripLocale(path);
  const other = locale === "bn" ? "en" : "bn";
  const fallbackHref = other === "bn" ? `/bn${plain === "/" ? "" : plain}` : plain;

  const go = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    saveLocale(other);
    const twin = readAlternate(other);
    if (twin) return router.push(twin);
    // No twin: the nearest parent that exists, with a note on arrival.
    if (other === "bn") sessionStorage.setItem(NOTE_KEY, "1");
    router.push(other === "bn" ? `/bn${parentOf(plain) === "/" ? "" : parentOf(plain)}` : "/");
  };

  const item = (l: "en" | "bn", label: string, short: string) =>
    l === locale ? (
      <span aria-current="true" lang={l} title={label} className="font-semibold text-foreground">
        {short}
      </span>
    ) : (
      <a
        href={fallbackHref}
        onClick={go}
        hrefLang={l}
        lang={l}
        title={label}
        aria-label={l === "bn" ? t("toBanglaLabel") : t("toEnglishLabel")}
        className="rounded-sm underline-offset-4 hover:text-foreground hover:underline"
      >
        {short}
      </a>
    );

  return (
    <nav
      aria-label={t("switcher")}
      className="flex items-center gap-1.5 text-xs text-muted-foreground"
    >
      {item("en", t("toEnglish"), "EN")}
      <span aria-hidden>·</span>
      {item("bn", t("toBangla"), "বাং")}
    </nav>
  );
}
