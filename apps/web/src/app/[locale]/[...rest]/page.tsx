import { notFound } from "next/navigation";
import { eachLocale } from "@/i18n/params";

/**
 * Any path nothing else matches. Unknown URLs are rewritten under [locale] by
 * the proxy, so they land here and render the localized not-found page inside
 * the public shell. (Unknown slugs under /blog and /projects are handled by
 * their own pages.)
 */
export function generateStaticParams() {
  return eachLocale([{ rest: ["__none__"] }]);
}

export default function CatchAll(): never {
  notFound();
}
