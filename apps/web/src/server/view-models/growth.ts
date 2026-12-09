/**
 * Pure mappers for the growth pages (Phase 6): SDK records → contract VMs.
 * Dates are stored as text ("2026-03-14" or "2018-09"); both forms format.
 */
import type {
  AwardVM,
  CommunityItemVM,
  CourseCardVM,
  LessonLinkVM,
  Locale,
  PressVM,
  TalkVM,
  VideoVM,
} from "@portfolio/contracts";
import type {
  Award,
  CommunityRole,
  Course,
  Lesson,
  PressMention,
  Talk,
  Video,
} from "@portfolio/portfolio-sdk";
import { formatDate, formatMonth, formatPeriod, labels, localePath } from "./labels";

/** "2026-03-14" → "14 Mar 2026"; "2018-09" → "Sep 2018". */
export function formatDay(value: string, locale: Locale): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? formatDate(new Date(`${value}T06:00:00Z`), locale)
    : formatMonth(value, locale);
}

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const videoVM = (v: Video, locale: Locale): VideoVM => ({
  id: v.id,
  title: v.title,
  href: v.url,
  platform: v.platform === "youtube" ? "YouTube" : titleCase(v.platform),
  locale: v.locale,
  date: v.publishedAt ? formatDate(v.publishedAt, locale) : null,
});

export function talkVM(t: Talk, videos: ReadonlyMap<string, Video>, locale: Locale): TalkVM {
  const video = t.videoId ? videos.get(t.videoId) : undefined;
  return {
    id: t.id,
    title: t.title,
    event: t.event,
    role: titleCase(t.role),
    date: formatDay(t.date, locale),
    dateIso: t.date,
    year: t.date.slice(0, 4),
    href: t.url,
    slides: t.slidesUrl,
    video: video ? videoVM(video, locale) : null,
  };
}

/** Talks grouped by year, newest year first (the reader already sorts by date). */
export function talksByYear(talks: TalkVM[]): { year: string; talks: TalkVM[] }[] {
  const out: { year: string; talks: TalkVM[] }[] = [];
  for (const t of talks) {
    const last = out.at(-1);
    if (last?.year === t.year) last.talks.push(t);
    else out.push({ year: t.year, talks: [t] });
  }
  return out;
}

/** First paragraph of the Markdown summary as plain text, for cards. */
export function plainSummary(md: string): string {
  const first = md.trim().split(/\n\s*\n/)[0] ?? "";
  return first
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function courseCardVM(c: Course, lessonCount: number, locale: Locale): CourseCardVM {
  const t = labels(locale);
  return {
    slug: c.slug,
    title: c.title,
    summary: plainSummary(c.summaryMd),
    level: titleCase(c.level),
    locale: c.locale,
    languageLabel: c.locale === "bn" ? t.bangla : t.english,
    lessonCount,
    href: localePath(locale, `/courses/${c.slug}`),
  };
}

export const lessonLinkVM = (
  courseSlug: string,
  l: Lesson,
  locale: Locale,
  current = false,
): LessonLinkVM => ({
  slug: l.slug,
  title: l.title,
  href: localePath(locale, `/courses/${courseSlug}/${l.slug}`),
  hasVideo: l.videoId !== null,
  current,
});

const KIND_LABEL = {
  contribution: "kindContribution",
  organiser: "kindOrganiser",
  mentor: "kindMentor",
  jury: "kindJury",
} as const;

export const communityVM = (c: CommunityRole, locale: Locale): CommunityItemVM => ({
  id: c.id,
  org: c.org,
  role: c.role,
  kind: c.kind,
  kindLabel: labels(locale)[KIND_LABEL[c.kind]],
  period: formatPeriod(c.start, c.end, locale),
  current: c.end === null,
  href: c.url,
});

export const awardVM = (a: Award, locale: Locale): AwardVM => ({
  id: a.id,
  title: a.title,
  issuer: a.issuer,
  kind: titleCase(a.kind),
  date: formatDay(a.date, locale),
  href: a.url,
});

export const pressVM = (p: PressMention, locale: Locale): PressVM => ({
  id: p.id,
  outlet: p.outlet,
  title: p.title,
  href: p.url,
  date: formatDay(p.date, locale),
  locale: p.locale,
});
