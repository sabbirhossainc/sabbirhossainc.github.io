import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import type { Locale } from "@portfolio/contracts";
import { routing } from "./routing";

export type LocaleParams = { params: Promise<{ locale: string }> };

/** The locale of the current route, or a 404 for anything unknown. */
export async function localeOf(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return locale;
}

/** [{ locale: "en" }, { locale: "bn" }]: every route under [locale] prerenders in both. */
export const localeParams = () => routing.locales.map((locale) => ({ locale }));

/** Crosses the locales with a child segment's params for generateStaticParams. */
export const eachLocale = <T extends object>(items: T[]) =>
  routing.locales.flatMap((locale) => items.map((item) => ({ locale, ...item })));
