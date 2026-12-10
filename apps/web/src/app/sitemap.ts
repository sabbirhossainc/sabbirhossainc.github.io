import type { MetadataRoute } from "next";
import { getSitemapEntries, SITEMAP_LOCALES } from "@/server/loaders/sitemap";

/** /sitemap/en.xml and /sitemap/bn.xml: one per language, each entry with its hreflang twin. */
export function generateSitemaps() {
  return SITEMAP_LOCALES.map((id) => ({ id }));
}

export default async function sitemap(props: {
  id: Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  const id = await props.id;
  return getSitemapEntries(id === "bn" ? "bn" : "en");
}
