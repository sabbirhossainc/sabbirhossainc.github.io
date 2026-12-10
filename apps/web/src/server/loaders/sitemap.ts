import "server-only";
import type { Locale } from "@portfolio/contracts";
import { FlagService, Tags } from "@portfolio/portfolio-sdk";
import { cacheLife, cacheTag } from "next/cache";
import { sdk } from "../container";
import { getFlags, listPosts } from "../public";
import { hasCaseStudy } from "../view-models/map";
import { localePath } from "../view-models/labels";
import { caseStudySlugs } from "./pages";
import { seoDefaults } from "./site";

export interface SitemapEntry {
  url: string;
  lastModified?: Date;
  alternates?: { languages: Record<string, string> };
}

/**
 * Pages whose flag is "live" (hidden, preview and coming-soon pages are not
 * listed), plus every published own post and every visible project with a case
 * study. One sitemap per locale; an entry names its other-language twin only
 * when that page really exists in both languages. Cached under the same tags as
 * the pages, so flipping a flag updates the sitemap together with navigation.
 */
const PAGES = [
  ["about", "/about"],
  ["blog", "/blog"],
  ["projects", "/projects"],
  ["contact", "/contact"],
  ["articles", "/articles"],
  ["talks", "/talks"],
  ["courses", "/courses"],
  ["community", "/community"],
  ["awards", "/awards"],
  ["press", "/press"],
  ["uses", "/uses"],
] as const;

export const SITEMAP_LOCALES: Locale[] = ["en", "bn"];

export async function getSitemapEntries(locale: Locale): Promise<SitemapEntry[]> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.flags, Tags.site, Tags.articles, Tags.projects, Tags.profile);
  const flags = await getFlags();
  // Bangla is listed only once locale.bn is live (preview stays out of search).
  if (locale === "bn" && flags["locale.bn"] !== "live") return [];
  const bnLive = flags["locale.bn"] === "live";

  const [d, enPosts, bnPosts, slugs, bnProfile, bnProjects] = await Promise.all([
    seoDefaults(),
    listPosts("en", 100, 0),
    bnLive ? listPosts("bn", 100, 0) : Promise.resolve(null),
    caseStudySlugs(),
    bnLive ? sdk.public.profile.get("bn") : Promise.resolve(null),
    bnLive ? sdk.public.projects.list("bn") : Promise.resolve(null),
  ]);
  const root = d.url.replace(/\/$/, "");
  const live = (key: string) =>
    FlagService.access(flags[`page.${key}`] ?? "hidden", { isOwner: false }) === "render";

  const abs = (l: Locale, path: string) => `${root}${localePath(l, path) || "/"}`;
  const bnProfileExists = !!bnProfile && !bnProfile.fallback;
  const bnPostSlugs = new Set(
    (bnPosts?.items ?? []).filter((a) => a.source === "own" && !a.fallback).map((a) => a.slug),
  );
  const bnProjectSlugs = new Set(
    (bnProjects ?? []).filter((p) => !p.fallback && hasCaseStudy(p)).map((p) => p.slug),
  );

  /** One entry for `path`; `inBn` says whether its Bangla twin exists. */
  const entry = (
    path: string,
    inBn: boolean,
    inEn: boolean,
    lastModified?: Date,
  ): SitemapEntry | null => {
    if (locale === "en" && !inEn) return null;
    if (locale === "bn" && !inBn) return null;
    const both = bnLive && inBn && inEn;
    return {
      url: abs(locale, path),
      ...(lastModified ? { lastModified } : {}),
      ...(both ? { alternates: { languages: { en: abs("en", path), bn: abs("bn", path) } } } : {}),
    };
  };

  const out: (SitemapEntry | null)[] = [entry("/", bnProfileExists, true)];
  for (const [key, path] of PAGES) {
    if (!live(key)) continue;
    // About reads the profile; the other pages have translated interface text.
    out.push(entry(path, key === "about" ? bnProfileExists : true, true));
  }
  if (live("blog")) {
    const own = (l: typeof enPosts | null) => (l?.items ?? []).filter((a) => a.source === "own");
    for (const a of own(enPosts))
      if (a.publishedAt)
        out.push(entry(`/blog/${a.slug}`, bnPostSlugs.has(a.slug), true, a.publishedAt));
    // Bangla-only posts have no English twin.
    for (const a of own(bnPosts))
      if (!a.fallback && a.publishedAt && !own(enPosts).some((e) => e.slug === a.slug))
        out.push(entry(`/blog/${a.slug}`, true, false, a.publishedAt));
  }
  if (live("projects"))
    for (const slug of slugs) out.push(entry(`/projects/${slug}`, bnProjectSlugs.has(slug), true));
  return out.filter((e): e is SitemapEntry => e !== null);
}
