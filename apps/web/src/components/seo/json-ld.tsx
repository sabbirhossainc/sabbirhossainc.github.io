import type { SeoVM } from "@portfolio/contracts";

/** JSON-LD from the SeoVM; "<" is escaped so content can't close the script. */
export function JsonLd({ seo }: { seo: SeoVM }) {
  if (seo.jsonLd.length === 0) return null;
  const json = JSON.stringify(seo.jsonLd.length === 1 ? seo.jsonLd[0] : seo.jsonLd).replace(
    /</g,
    "\u003c",
  );
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
