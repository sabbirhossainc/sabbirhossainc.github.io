/**
 * @portfolio/contracts 1.x: the only data shape a theme ever sees (D62).
 * Every view model (VM) is a Zod schema plus its inferred type. VMs are
 * display-ready: localised, dates formatted, URLs absolute, notes resolved.
 * A breaking change to any VM means contracts 2.0 and a migration note.
 *
 * 1.1.0 (Phase 5, additive): page VMs for about, projects, blog, contact,
 * search and 404; rendered article and case-study HTML with a table of
 * contents; ProjectCardVM.noteLabel for the wake-up badge.
 *
 * 1.2.0 (Phase 6, additive): growth VMs (videos, talks, courses and lessons,
 * awards, press, community), their pages, the coming-soon page, and four home
 * sections: English videos, Bangla videos, external articles, latest talks.
 *
 * 1.3.0 (Phase 12, additive): optional `lang` on item VMs whose text can be an
 * English fallback inside /bn; LayoutProps.slots (language switcher, banner).
 */
import { z } from "zod";

export const CONTRACTS_MAJOR = 1 as const;
export const CONTRACTS_VERSION = "1.3.0";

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
  /** `warning`: it worked, but something the owner should know went wrong after (e.g. a cache refresh). */
  | { ok: true; data: T; warning?: string }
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
  /** Set when the text is an English fallback inside /bn, so it is marked lang="en". */
  lang: Locale.optional(),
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
  /** Set when the text is an English fallback inside /bn, so it is marked lang="en". */
  lang: Locale.optional(),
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
  /** Set when the text is an English fallback inside /bn, so it is marked lang="en". */
  lang: Locale.optional(),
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
  /** Set when the text is an English fallback inside /bn, so it is marked lang="en". */
  lang: Locale.optional(),
  id: z.string(),
  name: z.string(),
  skills: z.array(z.string()),
});
export type SkillGroupVM = z.infer<typeof SkillGroupVM>;

export const ProjectCardVM = z.object({
  /** Set when the text is an English fallback inside /bn, so it is marked lang="en". */
  lang: Locale.optional(),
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
  /** e.g. Photo Booth's "API may take up to a minute to wake" (D54); the badge tooltip. */
  note: z.string().nullable(),
  /** Short badge text shown beside the Live link when there is a note. */
  noteLabel: z.string().nullable(),
  href: Url,
  year: z.number().int().nullable(),
});
export type ProjectCardVM = z.infer<typeof ProjectCardVM>;

export const ArticleCardVM = z.object({
  /** Set when the text is an English fallback inside /bn, so it is marked lang="en". */
  lang: Locale.optional(),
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

export const VideoVM = z.object({
  id: z.string(),
  title: z.string(),
  href: Url,
  platform: z.string(),
  locale: Locale,
  /** Formatted, or null when the date is unknown. */
  date: z.string().nullable(),
});
export type VideoVM = z.infer<typeof VideoVM>;

export const TalkVM = z.object({
  id: z.string(),
  title: z.string(),
  event: z.string(),
  role: z.string(),
  date: z.string(),
  dateIso: z.string(),
  year: z.string(),
  href: Url.nullable(),
  slides: Url.nullable(),
  video: VideoVM.nullable(),
});
export type TalkVM = z.infer<typeof TalkVM>;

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
  "videos-en": z.array(VideoVM),
  "videos-bn": z.array(VideoVM),
  "external-articles": z.array(ArticleCardVM),
  "latest-talks": z.array(TalkVM),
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
  block("videos-en", SectionVMSchemas["videos-en"]),
  block("videos-bn", SectionVMSchemas["videos-bn"]),
  block("external-articles", SectionVMSchemas["external-articles"]),
  block("latest-talks", SectionVMSchemas["latest-talks"]),
]);
export type SectionBlock = z.infer<typeof SectionBlock>;

export const HomePageVM = z.object({
  site: SiteSettingsVM,
  nav: NavVM,
  seo: SeoVM,
  sections: z.array(SectionBlock),
});
export type HomePageVM = z.infer<typeof HomePageVM>;

/** One heading in a rendered body, for the "On this page" list. */
export const TocItemVM = z.object({
  id: z.string(),
  text: z.string(),
  depth: z.union([z.literal(2), z.literal(3)]),
});
export type TocItemVM = z.infer<typeof TocItemVM>;

const PageBase = { site: SiteSettingsVM, nav: NavVM, seo: SeoVM };

export const ProjectPageVM = z.object({
  ...PageBase,
  project: ProjectCardVM,
  bodyMd: z.string(),
  /** Sanitised HTML rendered on the server from bodyMd (code highlighted). */
  bodyHtml: z.string(),
  toc: z.array(TocItemVM),
  gallery: z.array(ImageVM),
  stars: z.number().int().nonnegative(),
  backHref: Url,
});
export type ProjectPageVM = z.infer<typeof ProjectPageVM>;

export const ShareLinkVM = z.object({
  network: z.enum(["linkedin", "x", "facebook", "copy"]),
  label: z.string(),
  href: Url,
});
export type ShareLinkVM = z.infer<typeof ShareLinkVM>;

export const ArticlePageVM = z.object({
  ...PageBase,
  article: ArticleCardVM,
  bodyMd: z.string(),
  bodyHtml: z.string(),
  toc: z.array(TocItemVM),
  share: z.array(ShareLinkVM),
  cover: ImageVM.nullable(),
  /** True when the body is shown in English because no translation exists. */
  fallback: z.boolean(),
  backHref: Url,
  newer: LinkVM.nullable(),
  older: LinkVM.nullable(),
});
export type ArticlePageVM = z.infer<typeof ArticlePageVM>;

export const FactVM = z.object({ label: z.string(), value: z.string() });
export type FactVM = z.infer<typeof FactVM>;

export const AboutPageVM = z.object({
  ...PageBase,
  name: z.string(),
  headline: z.string(),
  avatar: ImageVM.nullable(),
  bioHtml: z.string(),
  facts: z.array(FactVM),
  knownFor: z.array(z.string()),
  links: z.array(SocialLinkVM),
  resume: LinkVM.nullable(),
  contact: LinkVM,
});
export type AboutPageVM = z.infer<typeof AboutPageVM>;

/** A row of the /projects archive. Projects without a case study link to their demo. */
export const ArchiveRowVM = z.object({
  /** Set when the text is an English fallback inside /bn, so it is marked lang="en". */
  lang: Locale.optional(),
  slug: z.string(),
  year: z.number().int().nullable(),
  title: z.string(),
  summary: z.string(),
  stack: z.array(z.string()),
  href: Url.nullable(),
  liveUrl: Url.nullable(),
  source: ProjectCardVM.shape.source,
  note: z.string().nullable(),
  noteLabel: z.string().nullable(),
});
export type ArchiveRowVM = z.infer<typeof ArchiveRowVM>;

export const ProjectsPageVM = z.object({
  ...PageBase,
  featured: z.array(ProjectCardVM),
  archive: z.array(ArchiveRowVM),
});
export type ProjectsPageVM = z.infer<typeof ProjectsPageVM>;

export const BlogPageVM = z.object({
  ...PageBase,
  posts: z.array(ArticleCardVM),
  tags: z.array(LinkVM),
  activeTag: z.string().nullable(),
  rssHref: Url,
  /** Shown under the list while there are fewer than three posts. */
  emptyNote: z.string().nullable(),
});
export type BlogPageVM = z.infer<typeof BlogPageVM>;

export const ContactPageVM = z.object({
  ...PageBase,
  intro: z.string(),
  links: z.array(SocialLinkVM),
  /** Null when Turnstile isn't configured; the form then can't be sent. */
  turnstileSiteKey: z.string().nullable(),
});
export type ContactPageVM = z.infer<typeof ContactPageVM>;

export const SearchHitVM = z.object({
  kind: z.enum(["project", "article"]),
  title: z.string(),
  snippet: z.string(),
  href: Url,
});
export type SearchHitVM = z.infer<typeof SearchHitVM>;

export const SearchPageVM = z.object({
  ...PageBase,
  query: z.string(),
  hits: z.array(SearchHitVM),
  popular: z.array(LinkVM),
});
export type SearchPageVM = z.infer<typeof SearchPageVM>;

export const NotFoundVM = z.object({
  site: SiteSettingsVM,
  nav: NavVM,
  links: z.array(LinkVM),
});
export type NotFoundVM = z.infer<typeof NotFoundVM>;

// ---- growth pages (1.2.0) ----

/** External writing on other publications (freeCodeCamp, dev.to…). */
export const ArticlesPageVM = z.object({
  ...PageBase,
  articles: z.array(ArticleCardVM),
  publishers: z.array(z.string()),
});
export type ArticlesPageVM = z.infer<typeof ArticlesPageVM>;

export const TalksPageVM = z.object({
  ...PageBase,
  /** Grouped by year, newest first. */
  years: z.array(z.object({ year: z.string(), talks: z.array(TalkVM) })),
  invite: LinkVM,
});
export type TalksPageVM = z.infer<typeof TalksPageVM>;

export const CourseCardVM = z.object({
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  level: z.string(),
  locale: Locale,
  /** e.g. "English" or "বাংলা", for the badge. */
  languageLabel: z.string(),
  lessonCount: z.number().int().nonnegative(),
  href: Url,
});
export type CourseCardVM = z.infer<typeof CourseCardVM>;

export const LessonLinkVM = z.object({
  slug: z.string(),
  title: z.string(),
  href: Url,
  hasVideo: z.boolean(),
  current: z.boolean(),
});
export type LessonLinkVM = z.infer<typeof LessonLinkVM>;

export const CoursesPageVM = z.object({
  ...PageBase,
  courses: z.array(CourseCardVM),
  videos: z.object({ en: z.array(VideoVM), bn: z.array(VideoVM) }),
});
export type CoursesPageVM = z.infer<typeof CoursesPageVM>;

export const CoursePageVM = z.object({
  ...PageBase,
  course: CourseCardVM,
  summaryHtml: z.string(),
  lessons: z.array(LessonLinkVM),
  start: LinkVM.nullable(),
  backHref: Url,
});
export type CoursePageVM = z.infer<typeof CoursePageVM>;

export const LessonPageVM = z.object({
  ...PageBase,
  course: LinkVM,
  title: z.string(),
  bodyHtml: z.string(),
  toc: z.array(TocItemVM),
  video: VideoVM.nullable(),
  lessons: z.array(LessonLinkVM),
  prev: LinkVM.nullable(),
  next: LinkVM.nullable(),
});
export type LessonPageVM = z.infer<typeof LessonPageVM>;

export const CommunityItemVM = z.object({
  id: z.string(),
  org: z.string(),
  role: z.string(),
  kind: z.enum(["contribution", "organiser", "mentor", "jury"]),
  kindLabel: z.string(),
  period: z.string(),
  current: z.boolean(),
  href: Url.nullable(),
});
export type CommunityItemVM = z.infer<typeof CommunityItemVM>;

export const CommunityPageVM = z.object({ ...PageBase, items: z.array(CommunityItemVM) });
export type CommunityPageVM = z.infer<typeof CommunityPageVM>;

export const AwardVM = z.object({
  id: z.string(),
  title: z.string(),
  issuer: z.string(),
  kind: z.string(),
  date: z.string(),
  href: Url.nullable(),
});
export type AwardVM = z.infer<typeof AwardVM>;

export const AwardsPageVM = z.object({ ...PageBase, awards: z.array(AwardVM) });
export type AwardsPageVM = z.infer<typeof AwardsPageVM>;

export const PressVM = z.object({
  id: z.string(),
  outlet: z.string(),
  title: z.string(),
  href: Url,
  date: z.string(),
  locale: Locale,
});
export type PressVM = z.infer<typeof PressVM>;

export const PressPageVM = z.object({ ...PageBase, mentions: z.array(PressVM) });
export type PressPageVM = z.infer<typeof PressPageVM>;

/** A flagged page in the "coming soon" state: short, noindex, footer-linked only. */
export const ComingSoonPageVM = z.object({
  ...PageBase,
  title: z.string(),
  message: z.string(),
  rssHref: Url,
  links: z.array(LinkVM),
});
export type ComingSoonPageVM = z.infer<typeof ComingSoonPageVM>;

/** What the contact form's server action accepts back. */
export type ContactResult = ActionResult<{ received: true }>;
