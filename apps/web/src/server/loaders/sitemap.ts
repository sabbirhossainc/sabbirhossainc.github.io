import "server-only";
import { FlagService, Tags } from "@portfolio/portfolio-sdk";
import { cacheLife, cacheTag } from "next/cache";
import { getFlags, listPosts } from "../public";
import { caseStudySlugs } from "./pages";
import { seoDefaults } from "./site";

export interface SitemapEntry {
  url: string;
  lastModified?: Date;
}

/**
 * Pages whose flag is "live" (hidden, preview and coming-soon pages are not
 * listed), plus every published own post and every visible project with a case
 * study. Cached under the same tags as the pages, so flipping a flag updates
 * the sitemap together with navigation.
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

export async function getSitemapEntries(): Promise<SitemapEntry[]> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.flags, Tags.site, Tags.articles, Tags.projects);
  const [d, flags, posts, slugs] = await Promise.all([
    seoDefaults(),
    getFlags(),
    listPosts("en", 100, 0),
    caseStudySlugs(),
  ]);
  const root = d.url.replace(/\/$/, "");
  const live = (key: string) =>
    FlagService.access(flags[`page.${key}`] ?? "hidden", { isOwner: false }) === "render";

  const out: SitemapEntry[] = [{ url: `${root}/` }];
  for (const [key, path] of PAGES) if (live(key)) out.push({ url: `${root}${path}` });
  if (live("blog"))
    for (const a of posts.items)
      if (a.source === "own" && a.publishedAt)
        out.push({ url: `${root}/blog/${a.slug}`, lastModified: a.publishedAt });
  if (live("projects")) for (const slug of slugs) out.push({ url: `${root}/projects/${slug}` });
  return out;
}
