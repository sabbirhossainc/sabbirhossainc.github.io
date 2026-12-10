import type { Locale } from "@portfolio/contracts";

import bn from "../../../messages/bn.json";
import en from "../../../messages/en.json";

/**
 * Display strings that live inside view models (VMs are display-ready, D62).
 * They come from messages/{en,bn}.json, the same files next-intl serves to the
 * app's own components, so there is one place to translate.
 */
export type Labels = typeof en.Labels;
const BN: Labels = bn.Labels; // fails to compile if bn.json misses a key

export const labels = (locale: Locale): Labels => (locale === "bn" ? BN : en.Labels);

const INTL: Record<Locale, string> = { en: "en-US", bn: "bn-BD" };

/** "2021-03" → "Mar 2021" (Bengali digits and month names in bn-BD). */
export function formatMonth(ym: string, locale: Locale): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y) return ym;
  if (!m)
    return new Intl.DateTimeFormat(INTL[locale], { year: "numeric" }).format(
      new Date(Date.UTC(y, 0, 1)),
    );
  return new Intl.DateTimeFormat(INTL[locale], {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

export function formatPeriod(start: string | null, end: string | null, locale: Locale): string {
  if (!start) return end ? formatMonth(end, locale) : "";
  return `${formatMonth(start, locale)} – ${end ? formatMonth(end, locale) : labels(locale).present}`;
}

/** "9 Dec 2026". */
export function formatDate(d: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(d);
}

export const localePath = (locale: Locale, href: string) =>
  locale === "en" ? href : `/${locale}${href === "/" ? "" : href}`;
