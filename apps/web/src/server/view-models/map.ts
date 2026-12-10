/**
 * Pure mappers from SDK records to contract view models. No I/O here, so they
 * are unit-tested against the in-memory SDK; loaders add caching and parsing.
 */
import type {
  ArchiveRowVM,
  ArticleCardVM,
  EducationVM,
  ExperienceItemVM,
  HeroVM,
  ImageVM,
  Locale,
  ProjectCardVM,
  SearchHitVM,
  ShareLinkVM,
  SkillGroupVM,
  SocialLinkVM,
} from "@portfolio/contracts";
import type {
  ArticleSummary,
  Education,
  Experience,
  Localized,
  Media,
  Profile,
  Project,
  SearchHit,
  SkillGroup,
  SocialLink,
} from "@portfolio/portfolio-sdk";
import { formatDate, formatPeriod, labels, localePath } from "./labels";

export type MediaIndex = ReadonlyMap<string, Media>;

/** `lang` for a VM: only set when a Bangla page shows English text (the fallback). */
const langOf = (x: { fallback: boolean; locale: Locale }): { lang?: Locale } =>
  x.fallback ? { lang: x.locale } : {};

export function image(media: MediaIndex, id: string | null): ImageVM | null {
  const m = id ? media.get(id) : undefined;
  return m ? { src: m.url, alt: m.alt, width: m.width, height: m.height } : null;
}

export const socialVM = (l: SocialLink): SocialLinkVM => ({
  platform: l.platform,
  label: l.label,
  href: l.url,
});

export function heroVM(
  p: Localized<Profile>,
  current: Localized<Experience> | undefined,
  media: MediaIndex,
  resumeHref: string | null,
  locale: Locale,
): HeroVM {
  const t = labels(locale);
  return {
    ...langOf(p),
    name: p.name,
    headline: p.headline,
    company: current?.company ?? null,
    stackLine: p.stackLine,
    tagline: p.tagline,
    location: p.location,
    openToWork: p.openToWork,
    avatar: image(media, p.avatarId),
    resume: resumeHref ? { label: t.resume, href: resumeHref } : null,
    contact: { label: t.contact, href: localePath(locale, "/contact") },
  };
}

/** The current role: a job with no end date. */
export const currentRole = (rows: Localized<Experience>[]) =>
  rows.find((e) => e.kind !== "career_gap" && e.end === null);

export function experienceVM(e: Localized<Experience>, locale: Locale): ExperienceItemVM {
  return {
    ...langOf(e),
    id: e.id,
    kind: e.kind,
    period: formatPeriod(e.start, e.end, locale),
    current: e.kind !== "career_gap" && e.end === null,
    company: e.company,
    role: e.role,
    location: e.location,
    bullets: e.bullets,
    note: e.note || null,
    url: e.url,
    logo: null,
  };
}

export function educationVM(e: Localized<Education>, locale: Locale): EducationVM {
  return {
    ...langOf(e),
    id: e.id,
    kind: e.kind,
    title: e.title,
    org: e.org,
    period: formatPeriod(e.start, e.end, locale),
    cgpa: e.cgpa,
    url: e.url,
  };
}

export const skillGroupVM = (g: Localized<SkillGroup>): SkillGroupVM => ({
  ...langOf(g),
  id: g.id,
  name: g.name,
  skills: g.skills.map((s) => s.name),
});

/** Stack chips: topics first (seeded or synced), then GitHub's languages. */
export const stackOf = (p: Project) => [...new Set([...p.topics, ...Object.keys(p.languages)])];

function source(p: Project): ProjectCardVM["source"] {
  if (p.repoPrivate) return { kind: "private" };
  return p.sourceUrl ? { kind: "public", url: p.sourceUrl } : null;
}

function note(p: Localized<Project>, locale: Locale) {
  return p.note
    ? { note: p.note, noteLabel: labels(locale).wakeLabel }
    : { note: null, noteLabel: null };
}

export function projectCardVM(
  p: Localized<Project>,
  media: MediaIndex,
  locale: Locale,
): ProjectCardVM {
  return {
    ...langOf(p),
    slug: p.slug,
    title: p.title,
    summary: p.summary,
    stack: stackOf(p),
    cover: image(media, p.coverId),
    liveUrl: p.liveUrl,
    source: source(p),
    // Ranks 1 and 2 get the large bento tiles (D48).
    size: p.featuredRank !== null && p.featuredRank <= 2 ? "large" : "small",
    ...note(p, locale),
    href: localePath(locale, `/projects/${p.slug}`),
    year: p.year,
  };
}

/** Featured projects and any with a written body get a case-study page. */
export const hasCaseStudy = (p: Project) => p.featuredRank !== null || p.bodyMd.trim() !== "";

export function archiveRowVM(p: Localized<Project>, locale: Locale): ArchiveRowVM {
  return {
    ...langOf(p),
    slug: p.slug,
    year: p.year,
    title: p.title,
    summary: p.summary,
    stack: stackOf(p),
    href: hasCaseStudy(p) ? localePath(locale, `/projects/${p.slug}`) : null,
    liveUrl: p.liveUrl,
    source: source(p),
    ...note(p, locale),
  };
}

export function articleCardVM(a: Localized<ArticleSummary>, locale: Locale): ArticleCardVM {
  const date = a.publishedAt ?? new Date(0);
  const external = a.source === "external" && a.externalUrl;
  return {
    ...langOf(a),
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    date: formatDate(date, locale),
    dateIso: date.toISOString(),
    readingMin: a.readingMin,
    tags: a.tags,
    href: external ? a.externalUrl! : localePath(locale, `/blog/${a.slug}`),
    external: external ? { publisher: a.publisher ?? "" } : null,
  };
}

export function shareLinks(url: string, title: string, locale: Locale): ShareLinkVM[] {
  const t = labels(locale);
  const u = encodeURIComponent(url);
  return [
    {
      network: "linkedin",
      label: t.shareLinkedIn,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
    },
    {
      network: "x",
      label: t.shareX,
      href: `https://x.com/intent/post?url=${u}&text=${encodeURIComponent(title)}`,
    },
    {
      network: "facebook",
      label: t.shareFacebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    },
    { network: "copy", label: t.copyLink, href: url },
  ];
}

export const searchHitVM = (h: SearchHit, locale: Locale): SearchHitVM => ({
  kind: h.kind,
  title: h.title,
  snippet: h.snippet,
  href: localePath(locale, h.kind === "project" ? `/projects/${h.slug}` : `/blog/${h.slug}`),
});
