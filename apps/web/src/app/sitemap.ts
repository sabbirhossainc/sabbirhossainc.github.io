import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/server/loaders/sitemap";

/** Live pages, published posts and case studies only (see the loader). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return getSitemapEntries();
}
