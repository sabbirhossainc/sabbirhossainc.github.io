import type { Locale, NavVM } from "@portfolio/contracts";
import { type FlagState, FlagService, type Viewer } from "@portfolio/portfolio-sdk";

/** Pages in header order. `primary` pages sit in the bar; the rest go under "More". */
const PAGES = [
  { key: "about", label: "About", href: "/about", slot: "primary" },
  { key: "blog", label: "Blog", href: "/blog", slot: "primary" },
  { key: "projects", label: "Projects", href: "/projects", slot: "primary" },
  { key: "contact", label: "Contact", href: "/contact", slot: "primary" },
  { key: "articles", label: "Articles", href: "/articles", slot: "more" },
  { key: "talks", label: "Talks", href: "/talks", slot: "more" },
  { key: "courses", label: "Courses", href: "/courses", slot: "more" },
  { key: "community", label: "Community", href: "/community", slot: "more" },
  { key: "awards", label: "Awards", href: "/awards", slot: "more" },
  { key: "press", label: "Press", href: "/press", slot: "more" },
  { key: "uses", label: "Uses", href: "/uses", slot: "more" },
] as const;

const prefix = (locale: Locale, href: string) => (locale === "en" ? href : `/${locale}${href}`);

/**
 * Header, "More" and footer from one flag set, so flipping a flag moves a page
 * everywhere at once. Live pages (and preview ones, for the owner) go in the
 * header; coming-soon pages are linked from the footer only (D34).
 */
export function buildNav(flags: Record<string, FlagState>, viewer: Viewer, locale: Locale): NavVM {
  const nav: NavVM = { primary: [], more: [], footer: [] };
  for (const p of PAGES) {
    const state = flags[`page.${p.key}`] ?? "hidden";
    const item = {
      key: p.key,
      label: p.label,
      href: prefix(locale, p.href),
      preview: state === "preview",
    };
    if (FlagService.inNav(state, viewer)) nav[p.slot].push(item);
    else if (state === "coming_soon") nav.footer.push({ ...item, preview: false });
  }
  nav.footer.push({ key: "rss", label: "RSS", href: prefix(locale, "/rss.xml"), preview: false });
  return nav;
}
