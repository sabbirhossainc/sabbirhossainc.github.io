"use server";

import type { SearchHitVM } from "@portfolio/contracts";
import { SearchHitVM as Hit } from "@portfolio/contracts";
import { sdk } from "../container";
import { searchHitVM } from "../view-models/map";

/** ⌘K: search as you type. Called debounced, one at a time, from the client. */
export async function searchSite(query: string): Promise<SearchHitVM[]> {
  const q = String(query ?? "")
    .trim()
    .slice(0, 100);
  if (q.length < 2) return [];
  try {
    const hits = await sdk.public.search({ q, locale: "en", limit: 8 });
    return hits.map((h) => Hit.parse(searchHitVM(h, "en")));
  } catch {
    return [];
  }
}
