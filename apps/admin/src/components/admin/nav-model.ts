/**
 * The admin's navigation as plain data, shared by the server shell and the
 * client sidebar, breadcrumb and command palette. No server-only imports, so
 * client components can use it directly. Icons are names, mapped to lucide
 * components on the client (functions don't cross the server boundary).
 */
export type NavIcon = "dashboard" | "site" | "about" | "work" | "growth" | "security";

export interface NavItem {
  href: string;
  label: string;
}

export interface NavGroup {
  /** Stable key for the open/closed cookie. */
  id: string;
  label: string;
  icon: NavIcon;
  items: NavItem[];
}

/** The one top-level item, above the groups (spec admin-shell). */
export const DASHBOARD: NavItem & { icon: NavIcon } = {
  href: "/",
  label: "Dashboard",
  icon: "dashboard",
};

export const ADMIN_NAV: NavGroup[] = [
  {
    id: "site",
    label: "Site",
    icon: "site",
    items: [
      { href: "/inbox", label: "Inbox" },
      { href: "/sections", label: "Sections" },
      { href: "/flags", label: "Pages and flags" },
      { href: "/analytics", label: "Analytics" },
      { href: "/integrations", label: "Integrations" },
      { href: "/settings", label: "Settings" },
      { href: "/security", label: "Security" },
    ],
  },
  {
    id: "about",
    label: "About me",
    icon: "about",
    items: [
      { href: "/profile", label: "Profile and résumé" },
      { href: "/social-links", label: "Social links" },
      { href: "/experience", label: "Experience" },
      { href: "/education", label: "Education" },
      { href: "/skill-groups", label: "Skill groups" },
      { href: "/skills", label: "Skills" },
      { href: "/testimonials", label: "Testimonials" },
    ],
  },
  {
    id: "work",
    label: "Work and writing",
    icon: "work",
    items: [
      { href: "/projects", label: "Projects" },
      { href: "/projects/import", label: "Import or add" },
      { href: "/articles", label: "Articles" },
      { href: "/media", label: "Media" },
    ],
  },
  {
    id: "growth",
    label: "Growth pages",
    icon: "growth",
    items: [
      { href: "/talks", label: "Talks" },
      { href: "/videos", label: "Videos" },
      { href: "/courses", label: "Courses" },
      { href: "/lessons", label: "Lessons" },
      { href: "/awards", label: "Awards" },
      { href: "/press", label: "Press" },
      { href: "/community", label: "Community" },
    ],
  },
  {
    id: "security",
    label: "Security",
    icon: "security",
    items: [{ href: "/audit", label: "Audit log" }],
  },
];

const matches = (pathname: string, href: string) =>
  href === DASHBOARD.href
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

/**
 * The href of the current nav item: the longest one the path matches, so
 * /projects/import lights up "Import or add" and not "Projects".
 */
export function activeHref(pathname: string, nav: NavGroup[] = ADMIN_NAV): string | undefined {
  return [DASHBOARD, ...nav.flatMap((g) => g.items)]
    .filter((i) => matches(pathname, i.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

/** The group holding a nav href, or undefined for Dashboard and unknown paths. */
export function groupOf(href: string, nav: NavGroup[] = ADMIN_NAV): NavGroup | undefined {
  return nav.find((g) => g.items.some((i) => i.href === href));
}

export interface Crumb {
  label: string;
  /** Present on every crumb but the page you're on; the group is never a link. */
  href?: string;
}

const STEP: Record<string, string> = { new: "New", review: "Review" };

/**
 * The top bar's breadcrumb (spec admin-shell): group › page, plus one more step
 * on routes below a page ("New", "Review", or the record's name, which detail
 * pages supply as `record`; "Edit" until they do).
 */
export function crumbsFor(pathname: string, record?: string, nav: NavGroup[] = ADMIN_NAV): Crumb[] {
  const href = activeHref(pathname, nav);
  if (!href) return [];
  if (href === DASHBOARD.href) return [{ label: DASHBOARD.label }];
  const group = groupOf(href, nav)!;
  const item = group.items.find((i) => i.href === href)!;
  if (pathname === href) return [{ label: group.label }, { label: item.label }];
  const step = pathname.slice(href.length + 1).split("/")[0]!;
  return [
    { label: group.label },
    { label: item.label, href },
    { label: STEP[step] ?? record ?? "Edit" },
  ];
}

const NAME_FIELDS = ["title", "name", "label", "company", "institution", "role", "key"] as const;

/** A record's readable name for the breadcrumb: its first non-empty label field. */
export function recordName(row: Record<string, unknown>): string | undefined {
  for (const f of NAME_FIELDS) {
    const v = row[f];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return undefined;
}

export interface PaletteEntry {
  id: string;
  label: string;
  href: string;
  /** True for "New …" entries, which create rather than open a page. */
  create?: boolean;
}

export interface PaletteGroup {
  heading: string;
  items: PaletteEntry[];
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The command palette's entries (design D7): Dashboard, one group per nav
 * group, then a Create group with New article and one "New <entity>" per
 * collection. `entities` is plain data from the server's entity registry.
 */
export function paletteEntries(
  nav: NavGroup[],
  entities: { key: string; singular: string }[],
): PaletteGroup[] {
  const go = (i: NavItem): PaletteEntry => ({ id: `go:${i.href}`, label: i.label, href: i.href });
  const create: PaletteEntry[] = [
    { id: "new:articles", label: "New article", href: "/articles/new", create: true },
    ...entities.map((e) => ({
      id: `new:${e.key}`,
      label: `New ${e.singular}`,
      href: `/${e.key}/new`,
      create: true,
    })),
  ];
  return [
    { heading: "General", items: [go(DASHBOARD)] },
    ...nav.map((g) => ({ heading: g.label, items: g.items.map(go) })),
    { heading: "Create", items: create.map((e) => ({ ...e, label: cap(e.label) })) },
  ];
}
