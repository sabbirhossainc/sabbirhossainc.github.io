import "server-only";
import { type FlagState, type Locale, Tags } from "@portfolio/portfolio-sdk";
import { cacheLife, cacheTag } from "next/cache";
import { sdk } from "./container";

/**
 * Cached public readers: decorators over sdk.public. The locale is an
 * argument, so it is part of the cache key. Admin writes invalidate the
 * same tags through the CacheInvalidator port.
 */
export async function getFlags() {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.flags, Tags.site);
  return sdk.public.flags.all();
}

/**
 * The state of the Bangla site (D42): hidden = /bn answers 404; preview = it
 * renders, noindex, with no link, hreflang or sitemap entry; live = everything.
 * English is always live.
 */
export async function getLocaleState(locale: Locale): Promise<FlagState> {
  if (locale === "en") return "live";
  return (await getFlags())["locale.bn"] ?? "hidden";
}

export async function getSections(page: string) {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.sections, Tags.site);
  return sdk.public.sections.list(page);
}

export async function listPosts(locale: Locale, limit = 20, offset = 0, tag?: string) {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.articles);
  return sdk.public.articles.list(locale, { limit, offset, ...(tag ? { tag } : {}) });
}

export async function getSiteTheme() {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.settings, Tags.site);
  return (await sdk.public.settings.get("site.theme")) ?? "default";
}
