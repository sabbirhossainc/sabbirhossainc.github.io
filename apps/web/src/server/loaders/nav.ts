import type { Locale, NavVM } from "@portfolio/contracts";
import { type FlagState, FlagService, type Viewer } from "@portfolio/portfolio-sdk";
import { type Labels, labels } from "../view-models/labels";

/** Pages in header order. `primary` pages sit in the bar; the rest go under "More". */
const PAGES = [
  { key: "about", label: "about", href: "/about", slot: "primary" },
  { key: "blog", label: "blog", href: "/blog", slot: "primary" },
  { key: "projects", label: "projects", href: "/projects", slot: "primary" },
  { key: "contact", label: "contact", href: "/contact", slot: "primary" },
  { key: "articles", label: "articles", href: "/articles", slot: "more" },
  { key: "talks", label: "talks", href: "/talks", slot: "more" },
  { key: "courses", label: "courses", href: "/courses", slot: "more" },
  { key: "community", label: "community", href: "/community", slot: "more" },
  { key: "awards", label: "awards", href: "/awards", slot: "more" },
  { key: "press", label: "press", href: "/press", slot: "more" },
  { key: "uses", label: "uses", href: "/uses", slot: "more" },
] as const satisfies readonly { key: string; label: keyof Labels; href: string; slot: string }[];

const prefix = (locale: Locale, href: string) => (locale === "en" ? href : `/${locale}${href}`);

/**
 * Header, "More" and footer from one flag set, so flipping a flag moves a page
 * everywhere at once. Live pages (and preview ones, for the owner) go in the
 * header; coming-soon pages are linked from the footer only (D34).
 */
export function buildNav(flags: Record<string, FlagState>, viewer: Viewer, locale: Locale): NavVM {
  const t = labels(locale);
  const nav: NavVM = { primary: [], more: [], footer: [] };
  for (const p of PAGES) {
    const state = flags[`page.${p.key}`] ?? "hidden";
    const item = {
      key: p.key,
      label: t[p.label],
      href: prefix(locale, p.href),
      preview: state === "preview",
    };
    if (FlagService.inNav(state, viewer)) nav[p.slot].push(item);
    else if (state === "coming_soon") nav.footer.push({ ...item, preview: false });
  }
  nav.footer.push({ key: "rss", label: "RSS", href: prefix(locale, "/rss.xml"), preview: false });
  return nav;
}
