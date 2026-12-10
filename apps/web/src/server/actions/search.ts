"use server";

import type { Locale, SearchHitVM } from "@portfolio/contracts";
import { SearchHitVM as Hit } from "@portfolio/contracts";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { sdk } from "../container";
import { searchHitVM } from "../view-models/map";

/** ⌘K: search as you type. Called debounced, one at a time, from the client. */
export async function searchSite(locale: Locale, query: string): Promise<SearchHitVM[]> {
  if (!hasLocale(routing.locales, locale)) return [];
  const q = String(query ?? "")
    .trim()
    .slice(0, 100);
  if (q.length < 2) return [];
  try {
    const hits = await sdk.public.search({ q, locale, limit: 8 });
    return hits.map((h) => Hit.parse(searchHitVM(h, locale)));
  } catch {
    return [];
  }
}
