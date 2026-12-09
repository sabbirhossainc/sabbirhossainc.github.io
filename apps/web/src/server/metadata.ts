import type { SeoVM } from "@portfolio/contracts";
import type { Metadata } from "next";

/** SeoVM (built by the SDK's SeoBuilder) → Next.js metadata. */
export function toMetadata(seo: SeoVM): Metadata {
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: seo.canonical, languages: seo.alternates },
    openGraph: {
      type:
        seo.openGraph.type === "article"
          ? "article"
          : seo.openGraph.type === "profile"
            ? "profile"
            : "website",
      title: seo.title,
      description: seo.description,
      url: seo.canonical,
      locale: seo.openGraph.locale,
      ...(seo.openGraph.image ? { images: [seo.openGraph.image] } : {}),
    },
    twitter: { card: seo.openGraph.image ? "summary_large_image" : "summary", title: seo.title },
    robots: seo.noindex ? { index: false, follow: true } : undefined,
  };
}
