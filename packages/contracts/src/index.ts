/**
 * @portfolio/contracts 1.x: the only data shape a theme ever sees (D62).
 * Every view model (VM) is a Zod schema plus its inferred type. VMs are
 * display-ready: localised, dates formatted, URLs absolute, notes resolved.
 * A breaking change to any VM means contracts 2.0 and a migration note.
 */
import { z } from "zod";

export const CONTRACTS_MAJOR = 1 as const;

export const Locale = z.enum(["en", "bn"]);
export type Locale = z.infer<typeof Locale>;

export const ErrorCode = z.enum([
  "NOT_FOUND",
  "VALIDATION",
  "FORBIDDEN",
  "CONFLICT",
  "RATE_LIMITED",
  "INTERNAL",
]);
export type ErrorCode = z.infer<typeof ErrorCode>;

/** What every server action returns. */
export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: ErrorCode; message: string; fieldErrors?: Record<string, string[]> };

const Url = z.string().refine((v) => /^(https?:\/\/|\/)/.test(v), "absolute URL or root path");

export const ImageVM = z.object({
  src: Url,
  alt: z.string(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
});
export type ImageVM = z.infer<typeof ImageVM>;

export const LinkVM = z.object({ label: z.string(), href: Url });
export type LinkVM = z.infer<typeof LinkVM>;

export const SocialLinkVM = z.object({
  platform: z.string(),
  label: z.string(),
  href: Url,
});
export type SocialLinkVM = z.infer<typeof SocialLinkVM>;

export const NavItemVM = z.object({
  key: z.string(),
  label: z.string(),
  href: Url,
  /** Owner-only preview pages are marked so a theme can badge them. */
  preview: z.boolean(),
});
export const NavVM = z.object({
  primary: z.array(NavItemVM),
  more: z.array(NavItemVM),
  footer: z.array(NavItemVM),
});
export type NavVM = z.infer<typeof NavVM>;

export const SiteSettingsVM = z.object({
  siteName: z.string(),
  locale: Locale,
  /** Locales with a live or (for the owner) preview version of the site. */
  locales: z.array(Locale),
  theme: z.string(),
  colorScheme: z.enum(["system", "light", "dark"]),
  year: z.number().int(),
});
export type SiteSettingsVM = z.infer<typeof SiteSettingsVM>;

export const SeoVM = z.object({
  title: z.string(),
  description: z.string(),
  canonical: Url,
  alternates: z.record(z.string(), Url),
  openGraph: z.object({
    type: z.enum(["website", "article", "profile"]),
    image: Url.nullable(),
    locale: z.string(),
  }),
  noindex: z.boolean(),
  jsonLd: z.array(z.record(z.string(), z.unknown())),
});
export type SeoVM = z.infer<typeof SeoVM>;

export const HeroVM = z.object({
  name: z.string(),
  headline: z.string(),
  company: z.string().nullable(),
  stackLine: z.string(),
  tagline: z.string(),
  location: z.string(),
  openToWork: z.boolean(),
  avatar: ImageVM.nullable(),
  resume: LinkVM.nullable(),
  contact: LinkVM,
});
export type HeroVM = z.infer<typeof HeroVM>;

export const KnownForVM = z.object({ items: z.array(z.string()) });
export type KnownForVM = z.infer<typeof KnownForVM>;

export const ProfilesVM = z.object({ links: z.array(SocialLinkVM) });
export type ProfilesVM = z.infer<typeof ProfilesVM>;

export const AboutVM = z.object({ bodyMd: z.string() });
export type AboutVM = z.infer<typeof AboutVM>;

export const ExperienceItemVM = z.object({
  id: z.string(),
  kind: z.enum(["job", "internship", "freelance", "career_gap"]),
  /** Formatted for the page's locale, e.g. "Jan 2026 – Present". */
  period: z.string(),
  current: z.boolean(),
  company: z.string().nullable(),
  role: z.string().nullable(),
  location: z.string(),
  bullets: z.array(z.string()),
  note: z.string().nullable(),
  url: Url.nullable(),
  logo: ImageVM.nullable(),
});
export type ExperienceItemVM = z.infer<typeof ExperienceItemVM>;

export const EducationVM = z.object({
  id: z.string(),
  kind: z.enum(["degree", "certification"]),
  title: z.string(),
  org: z.string(),
  period: z.string(),
  /** Null when hidden with its own toggle. */
  cgpa: z.string().nullable(),
  url: Url.nullable(),
});
export type EducationVM = z.infer<typeof EducationVM>;

export const SkillGroupVM = z.object({
  id: z.string(),
  name: z.string(),
  skills: z.array(z.string()),
});
export type SkillGroupVM = z.infer<typeof SkillGroupVM>;

export const ProjectCardVM = z.object({
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  stack: z.array(z.string()),
  cover: ImageVM.nullable(),
  liveUrl: Url.nullable(),
  source: z
    .discriminatedUnion("kind", [
      z.object({ kind: z.literal("public"), url: Url }),
      z.object({ kind: z.literal("private") }),
    ])
    .nullable(),
  size: z.enum(["large", "small"]),
  /** e.g. Photo Booth's "API may take up to a minute to wake" (D54). */
  note: z.string().nullable(),
  href: Url,
  year: z.number().int().nullable(),
});
export type ProjectCardVM = z.infer<typeof ProjectCardVM>;

export const ArticleCardVM = z.object({
  slug: z.string(),
  title: z.string(),
  excerpt: z.string(),
  date: z.string(),
  dateIso: z.string(),
  readingMin: z.number().int().nonnegative(),
  tags: z.array(z.string()),
  href: Url,
  external: z.object({ publisher: z.string() }).nullable(),
});
export type ArticleCardVM = z.infer<typeof ArticleCardVM>;

export const ContactVM = z.object({
  heading: z.string(),
  href: Url,
  links: z.array(SocialLinkVM),
});
export type ContactVM = z.infer<typeof ContactVM>;

/** Section key → VM. A theme renders a section from its VM alone. */
export const SectionVMSchemas = {
  hero: HeroVM,
  "known-for": KnownForVM,
  profiles: ProfilesVM,
  about: AboutVM,
  experience: z.array(ExperienceItemVM),
  "featured-projects": z.array(ProjectCardVM),
  "latest-posts": z.array(ArticleCardVM),
  skills: z.array(SkillGroupVM),
  education: z.array(EducationVM),
  contact: ContactVM,
} as const;

export type SectionVMs = {
  [K in keyof typeof SectionVMSchemas]: z.infer<(typeof SectionVMSchemas)[K]>;
};
export type SectionKey = keyof SectionVMs;
export const SECTION_KEYS = Object.keys(SectionVMSchemas) as SectionKey[];

const block = <K extends string, S extends z.ZodType>(key: K, vm: S) =>
  z.object({ key: z.literal(key), title: z.string().nullable(), vm });

export const SectionBlock = z.discriminatedUnion("key", [
  block("hero", SectionVMSchemas.hero),
  block("known-for", SectionVMSchemas["known-for"]),
  block("profiles", SectionVMSchemas.profiles),
  block("about", SectionVMSchemas.about),
  block("experience", SectionVMSchemas.experience),
  block("featured-projects", SectionVMSchemas["featured-projects"]),
  block("latest-posts", SectionVMSchemas["latest-posts"]),
  block("skills", SectionVMSchemas.skills),
  block("education", SectionVMSchemas.education),
  block("contact", SectionVMSchemas.contact),
]);
export type SectionBlock = z.infer<typeof SectionBlock>;

export const HomePageVM = z.object({
  site: SiteSettingsVM,
  nav: NavVM,
  seo: SeoVM,
  sections: z.array(SectionBlock),
});
export type HomePageVM = z.infer<typeof HomePageVM>;

export const ProjectPageVM = z.object({
  site: SiteSettingsVM,
  nav: NavVM,
  seo: SeoVM,
  project: ProjectCardVM,
  bodyMd: z.string(),
  gallery: z.array(ImageVM),
  stars: z.number().int().nonnegative(),
});
export type ProjectPageVM = z.infer<typeof ProjectPageVM>;

export const ArticlePageVM = z.object({
  site: SiteSettingsVM,
  nav: NavVM,
  seo: SeoVM,
  article: ArticleCardVM,
  bodyMd: z.string(),
  cover: ImageVM.nullable(),
  /** True when the body is shown in English because no translation exists. */
  fallback: z.boolean(),
});
export type ArticlePageVM = z.infer<typeof ArticlePageVM>;
