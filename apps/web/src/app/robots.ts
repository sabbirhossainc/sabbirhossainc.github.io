import type { MetadataRoute } from "next";

const ROOT = "https://sabbirhossain.dev";

/** Admin, the API and search results stay out of crawlers' reach. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/search", "/bn/search"] }],
    sitemap: [`${ROOT}/sitemap/en.xml`, `${ROOT}/sitemap/bn.xml`],
    host: ROOT,
  };
}
