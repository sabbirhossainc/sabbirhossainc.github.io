"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LOCALE_COOKIE } from "@/i18n/routing";
import { NOTE_KEY, saveLocale } from "./language-switcher";
import { useAlternate } from "./use-alternate";

const hasChoice = () => document.cookie.split("; ").some((c) => c.startsWith(`${LOCALE_COOKIE}=`));
const prefersBangla = () => navigator.languages?.some((l) => l.toLowerCase().startsWith("bn"));

/**
 * A thin bar above the header, entirely client-side so the server response is
 * the same for everyone and stays cached (D47):
 * - on an English page that has a Bangla twin, when the browser prefers Bangla
 *   and no choice is saved: "This page is also in Bangla";
 * - after the switcher sent someone to a Bangla parent: a one-time note.
 * Dismissing saves English as the choice, so it never returns.
 */
export function LanguageHint() {
  const t = useTranslations("Locale");
  const locale = useLocale();
  const path = usePathname();
  const router = useRouter();
  const twin = useAlternate("bn", path);
  const [mode, setMode] = useState<"hint" | "note" | null>(null);

  // Browser-only facts (storage, cookie, navigator), read after hydration.
  useEffect(() => {
    const id = setTimeout(() => {
      if (sessionStorage.getItem(NOTE_KEY) && locale === "bn") {
        sessionStorage.removeItem(NOTE_KEY);
        setMode("note");
      } else if (locale === "en" && prefersBangla() && !hasChoice()) setMode("hint");
      else if (locale !== "bn") setMode(null);
    }, 0);
    return () => clearTimeout(id);
  }, [locale, path]);

  if (mode === "note")
    return (
      <Bar label={t("switcher")} lang="bn" onClose={() => setMode(null)} close={t("hintClose")}>
        <span>{t("noTranslation")}</span>
      </Bar>
    );
  if (mode !== "hint" || !twin) return null;
  const dismiss = () => {
    saveLocale("en");
    setMode(null);
  };
  return (
    <Bar label={t("switcher")} lang="bn" onClose={dismiss} close={t("hintDismiss")}>
      <span>{t("hint")}</span>
      <a
        href={twin}
        hrefLang="bn"
        onClick={(e) => {
          e.preventDefault();
          saveLocale("bn");
          router.push(twin);
        }}
        className="font-medium underline underline-offset-4"
      >
        {t("hintAction")} →
      </a>
    </Bar>
  );
}

function Bar({
  label,
  lang,
  onClose,
  close,
  children,
}: {
  label: string;
  lang: string;
  onClose: () => void;
  close: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      lang={lang}
      data-testid="language-hint"
      className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b bg-muted px-4 py-2 text-sm"
    >
      {children}
      <button
        type="button"
        onClick={onClose}
        className="text-muted-foreground hover:text-foreground"
      >
        {close}
      </button>
    </div>
  );
}
