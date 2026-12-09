import "server-only";
import {
  ArticlesPageVM,
  AwardsPageVM,
  ComingSoonPageVM,
  CommunityPageVM,
  CoursePageVM,
  CoursesPageVM,
  LessonPageVM,
  type Locale,
  PressPageVM,
  TalksPageVM,
} from "@portfolio/contracts";
import { DomainError, Tags, type Video } from "@portfolio/portfolio-sdk";
import { cacheLife, cacheTag } from "next/cache";
import { sdk } from "../container";
import { renderMarkdown } from "../markdown";
import { listPosts } from "../public";
import {
  awardVM,
  communityVM,
  courseCardVM,
  lessonLinkVM,
  pressVM,
  talksByYear,
  talkVM,
  videoVM,
} from "../view-models/growth";
import { type Labels, labels, localePath } from "../view-models/labels";
import { articleCardVM } from "../view-models/map";
import { base, pageAccess, seo } from "./site";

/** The growth pages (D23). Each is behind `page.<key>`; see FlagService.access. */
export const GROWTH_PAGES = {
  articles: { title: "articles", soon: "soonArticles" },
  talks: { title: "talks", soon: "soonTalks" },
  courses: { title: "courses", soon: "soonCourses" },
  community: { title: "community", soon: "soonCommunity" },
  awards: { title: "awards", soon: "soonAwards" },
  press: { title: "press", soon: "soonPress" },
  uses: { title: "uses", soon: "soonUses" },
} as const satisfies Record<string, { title: keyof Labels; soon: keyof Labels }>;
export type GrowthKey = keyof typeof GROWTH_PAGES;

/** A flagged page's answer: the page, its coming-soon stand-in, or null for 404. */
export type Flagged<T> = { kind: "page"; vm: T } | { kind: "coming_soon"; vm: ComingSoonPageVM };

async function orNull<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    if (e instanceof DomainError && e.code === "NOT_FOUND") return null;
    throw e;
  }
}

/** Coming-soon page for a flagged page: short, noindex, never in the sitemap. */
export async function getComingSoonPage(key: GrowthKey, locale: Locale): Promise<ComingSoonPageVM> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags);
  const t = labels(locale);
  const page = GROWTH_PAGES[key];
  return ComingSoonPageVM.parse({
    ...(await base(locale)),
    seo: await seo(locale, (s) =>
      s.path(`/${key}`).title(t[page.title]).description(t[page.soon]).noindex(),
    ),
    title: t[page.title],
    message: t[page.soon],
    rssHref: localePath(locale, "/rss.xml"),
    links: [
      { label: t.blog, href: localePath(locale, "/blog") },
      { label: t.contact, href: localePath(locale, "/contact") },
    ],
  });
}

/** Wraps a page loader with its flag: hidden → null, coming soon → stand-in. */
async function flagged<T>(
  key: GrowthKey,
  locale: Locale,
  load: () => Promise<T>,
): Promise<Flagged<T> | null> {
  const access = await pageAccess(key);
  if (access === "not_found") return null;
  if (access === "coming_soon")
    return { kind: "coming_soon", vm: await getComingSoonPage(key, locale) };
  return { kind: "page", vm: await load() };
}

const videoIndex = async (ids: (string | null)[]) =>
  new Map<string, Video>(
    (await sdk.public.growth.videosByIds(ids.filter((i): i is string => !!i))).map((v) => [
      v.id,
      v,
    ]),
  );

export async function getArticlesPage(locale: Locale): Promise<Flagged<ArticlesPageVM> | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.articles);
  return flagged("articles", locale, async () => {
    const [shell, page] = await Promise.all([base(locale), listPosts(locale, 50, 0)]);
    const ext = page.items.filter((a) => a.source === "external");
    const t = labels(locale);
    return ArticlesPageVM.parse({
      ...shell,
      seo: await seo(locale, (s) =>
        s.path("/articles").title(t.articles).description("Articles published on other sites."),
      ),
      articles: ext.map((a) => articleCardVM(a, locale)),
      publishers: [...new Set(ext.map((a) => a.publisher).filter((p): p is string => !!p))],
    });
  });
}

export async function getTalksPage(locale: Locale): Promise<Flagged<TalksPageVM> | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.talks, Tags.videos);
  return flagged("talks", locale, async () => {
    const [shell, talks] = await Promise.all([base(locale), sdk.public.growth.talks()]);
    const videos = await videoIndex(talks.map((x) => x.videoId));
    const t = labels(locale);
    return TalksPageVM.parse({
      ...shell,
      seo: await seo(locale, (s) =>
        s.path("/talks").title(t.talks).description("Talks, workshops and interviews."),
      ),
      years: talksByYear(talks.map((x) => talkVM(x, videos, locale))),
      invite: { label: t.inviteTalk, href: localePath(locale, "/contact") },
    });
  });
}

export async function getCoursesPage(locale: Locale): Promise<Flagged<CoursesPageVM> | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.courses, Tags.videos);
  return flagged("courses", locale, async () => {
    const [shell, courses, en, bn] = await Promise.all([
      base(locale),
      sdk.public.growth.courses(),
      sdk.public.growth.videos("en"),
      sdk.public.growth.videos("bn"),
    ]);
    const counts = await Promise.all(
      courses.map(async (c) => (await sdk.public.growth.course(c.slug)).lessons.length),
    );
    const t = labels(locale);
    return CoursesPageVM.parse({
      ...shell,
      seo: await seo(locale, (s) =>
        s.path("/courses").title(t.courses).description("Courses, lessons and videos."),
      ),
      courses: courses.map((c, i) => courseCardVM(c, counts[i]!, locale)),
      videos: { en: en.map((v) => videoVM(v, locale)), bn: bn.map((v) => videoVM(v, locale)) },
    });
  });
}

/** Course and lesson pages render only when /courses is live; otherwise 404. */
export async function getCoursePage(slug: string, locale: Locale): Promise<CoursePageVM | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.courses, Tags.course(slug));
  if ((await pageAccess("courses")) !== "render") return null;
  const found = await orNull(sdk.public.growth.course(slug));
  if (!found) return null;
  const { course, lessons } = found;
  const [shell, summary] = await Promise.all([base(locale), renderMarkdown(course.summaryMd)]);
  const card = courseCardVM(course, lessons.length, locale);
  const links = lessons.map((l) => lessonLinkVM(slug, l, locale));
  return CoursePageVM.parse({
    ...shell,
    seo: await seo(locale, (s) =>
      s.path(`/courses/${slug}`).title(course.title).description(card.summary),
    ),
    course: card,
    summaryHtml: summary.html,
    lessons: links,
    start: links[0] ? { label: links[0].title, href: links[0].href } : null,
    backHref: localePath(locale, "/courses"),
  });
}

export async function getLessonPage(
  courseSlug: string,
  lessonSlug: string,
  locale: Locale,
): Promise<LessonPageVM | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.courses, Tags.course(courseSlug), Tags.videos);
  if ((await pageAccess("courses")) !== "render") return null;
  const found = await orNull(sdk.public.growth.lesson(courseSlug, lessonSlug));
  if (!found) return null;
  const { course, lesson, prev, next, lessons } = found;
  const [shell, body, videos] = await Promise.all([
    base(locale),
    renderMarkdown(lesson.bodyMd),
    videoIndex([lesson.videoId]),
  ]);
  const video = lesson.videoId ? videos.get(lesson.videoId) : undefined;
  const link = (l: typeof prev) =>
    l ? { label: l.title, href: localePath(locale, `/courses/${courseSlug}/${l.slug}`) } : null;
  return LessonPageVM.parse({
    ...shell,
    seo: await seo(locale, (s) =>
      s
        .path(`/courses/${courseSlug}/${lessonSlug}`)
        .title(`${lesson.title} · ${course.title}`)
        .description(`${course.title}: ${lesson.title}`),
    ),
    course: { label: course.title, href: localePath(locale, `/courses/${courseSlug}`) },
    title: lesson.title,
    bodyHtml: body.html,
    toc: body.toc,
    video: video ? videoVM(video, locale) : null,
    lessons: lessons.map((l) => lessonLinkVM(courseSlug, l, locale, l.id === lesson.id)),
    prev: link(prev),
    next: link(next),
  });
}

/** Slugs to prerender; a placeholder when there are none (it 404s). */
export async function courseParams(): Promise<{ slug: string; lesson: string }[]> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.courses);
  const courses = await sdk.public.growth.courses();
  const out: { slug: string; lesson: string }[] = [];
  for (const c of courses) {
    const { lessons } = await sdk.public.growth.course(c.slug);
    for (const l of lessons) out.push({ slug: c.slug, lesson: l.slug });
    if (!lessons.length) out.push({ slug: c.slug, lesson: "__none__" });
  }
  return out;
}

export async function getCommunityPage(locale: Locale): Promise<Flagged<CommunityPageVM> | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.community);
  return flagged("community", locale, async () => {
    const [shell, items] = await Promise.all([base(locale), sdk.public.growth.community()]);
    const t = labels(locale);
    return CommunityPageVM.parse({
      ...shell,
      seo: await seo(locale, (s) =>
        s
          .path("/community")
          .title(t.community)
          .description("Open-source contributions, organising and mentoring."),
      ),
      items: items.map((c) => communityVM(c, locale)),
    });
  });
}

export async function getAwardsPage(locale: Locale): Promise<Flagged<AwardsPageVM> | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.recognition);
  return flagged("awards", locale, async () => {
    const [shell, awards] = await Promise.all([base(locale), sdk.public.growth.awards()]);
    const t = labels(locale);
    return AwardsPageVM.parse({
      ...shell,
      seo: await seo(locale, (s) =>
        s.path("/awards").title(t.awards).description("Awards, recognition and certifications."),
      ),
      awards: awards.map((a) => awardVM(a, locale)),
    });
  });
}

export async function getPressPage(locale: Locale): Promise<Flagged<PressPageVM> | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.recognition);
  return flagged("press", locale, async () => {
    const [shell, mentions] = await Promise.all([base(locale), sdk.public.growth.press()]);
    const t = labels(locale);
    return PressPageVM.parse({
      ...shell,
      seo: await seo(locale, (s) =>
        s.path("/press").title(t.press).description("Press mentions and features."),
      ),
      mentions: mentions.map((m) => pressVM(m, locale)),
    });
  });
}
