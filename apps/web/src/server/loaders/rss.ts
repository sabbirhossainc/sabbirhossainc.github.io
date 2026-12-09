import "server-only";
import type { Locale } from "@portfolio/contracts";
import { Tags } from "@portfolio/portfolio-sdk";
import { cacheLife, cacheTag } from "next/cache";
import { listPosts } from "../public";
import { localePath } from "../view-models/labels";
import { seoDefaults } from "./site";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function getRssFeed(locale: Locale): Promise<string> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.articles, Tags.settings);
  const [d, page] = await Promise.all([seoDefaults(), listPosts(locale, 50, 0)]);
  const root = d.url.replace(/\/$/, "");
  const items = page.items
    .filter((a) => a.source === "own" && a.publishedAt)
    .map((a) => {
      const url = `${root}${localePath(locale, `/blog/${a.slug}`)}`;
      return `    <item>
      <title>${esc(a.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${a.publishedAt!.toUTCString()}</pubDate>
      <description>${esc(a.excerpt)}</description>
${a.tags.map((t) => `      <category>${esc(t)}</category>`).join("\n")}
    </item>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(d.siteName)}</title>
    <link>${root}${localePath(locale, "/blog")}</link>
    <description>${esc(d.description)}</description>
    <language>${locale === "bn" ? "bn-BD" : "en"}</language>
    <atom:link href="${root}${localePath(locale, "/rss.xml")}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}
