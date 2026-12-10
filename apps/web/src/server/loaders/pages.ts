import "server-only";
import {
  AboutPageVM,
  ArticlePageVM,
  BlogPageVM,
  ContactPageVM,
  type Locale,
  NotFoundVM,
  ProjectPageVM,
  ProjectsPageVM,
  SearchPageVM,
} from "@portfolio/contracts";
import { DomainError, Tags } from "@portfolio/portfolio-sdk";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { sdk } from "../container";
import { env } from "../env";
import { renderMarkdown } from "../markdown";
import { listPosts } from "../public";
import { formatMonth, labels, localePath } from "../view-models/labels";
import {
  archiveRowVM,
  articleCardVM,
  currentRole,
  hasCaseStudy,
  image,
  projectCardVM,
  searchHitVM,
  shareLinks,
  socialVM,
} from "../view-models/map";
import { base, mediaIndex, pageIsLive, resumeHref, seo, seoDefaults, withBangla } from "./site";

/** NOT_FOUND from the SDK becomes null, so the route can call notFound(). */
async function orNull<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    if (e instanceof DomainError && e.code === "NOT_FOUND") return null;
    throw e;
  }
}

export async function getAboutPage(locale: Locale): Promise<AboutPageVM | null> {
  "use cache";
  cacheLife("max");
  cacheTag(
    Tags.site,
    Tags.flags,
    Tags.profile,
    Tags.socials,
    Tags.experience,
    Tags.education,
    Tags.settings,
    Tags.media,
  );
  if (!(await pageIsLive("about"))) return null;
  const [shell, profile, socials, experience, education, resume] = await Promise.all([
    base(locale),
    sdk.public.profile.get(locale),
    sdk.public.profile.socialLinks(),
    sdk.public.profile.experience(locale),
    sdk.public.profile.education(locale),
    resumeHref(),
  ]);
  const t = labels(locale);
  const media = await mediaIndex([profile.avatarId]);
  const current = currentRole(experience);
  const first = experience
    .filter((e) => e.kind !== "career_gap")
    .map((e) => e.start)
    .sort()[0];
  const degree = education.find((e) => e.kind === "degree");
  const facts = [
    { label: t.factBased, value: profile.location },
    current ? { label: t.factNow, value: `${current.role} ${t.at} ${current.company}` } : null,
    { label: t.factStack, value: profile.stackLine },
    first ? { label: t.factSince, value: formatMonth(first, locale) } : null,
    degree ? { label: t.factEducation, value: `${degree.title}, ${degree.org}` } : null,
  ].filter((f): f is { label: string; value: string } => f !== null && !!f.value);
  const bio = await renderMarkdown(profile.bioMd);
  const bnProfile = locale === "bn" ? profile : await sdk.public.profile.get("bn");

  return AboutPageVM.parse({
    ...shell,
    seo: await seo(
      locale,
      (s) => s.path("/about").title(t.about).description(profile.tagline).type("profile"),
      { translated: withBangla(!bnProfile.fallback), fallback: profile.fallback },
    ),
    name: profile.name,
    headline: profile.headline,
    avatar: image(media, profile.avatarId),
    bioHtml: bio.html,
    facts,
    knownFor: profile.knownFor,
    links: socials.map(socialVM),
    resume: resume ? { label: t.resume, href: resume } : null,
    contact: { label: t.contact, href: localePath(locale, "/contact") },
  });
}

export async function getProjectsPage(locale: Locale): Promise<ProjectsPageVM | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.projects, Tags.media);
  if (!(await pageIsLive("projects"))) return null;
  const [shell, all] = await Promise.all([base(locale), sdk.public.projects.list(locale)]);
  const featured = all
    .filter((p) => p.featuredRank !== null)
    .sort((a, b) => a.featuredRank! - b.featuredRank!);
  const rest = all
    .filter((p) => p.featuredRank === null)
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.sort - b.sort);
  const media = await mediaIndex(featured.map((p) => p.coverId));
  return ProjectsPageVM.parse({
    ...shell,
    seo: await seo(locale, (s) =>
      s.path("/projects").title(labels(locale).projects).description(labels(locale).projectsLede),
    ),
    featured: featured.map((p) => projectCardVM(p, media, locale)),
    archive: rest.map((p) => archiveRowVM(p, locale)),
  });
}

/** Slugs to prerender: featured projects and any with a written case study. */
export async function caseStudySlugs(): Promise<string[]> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.projects);
  const all = await sdk.public.projects.list("en");
  return all.filter(hasCaseStudy).map((p) => p.slug);
}

export async function getProjectPage(slug: string, locale: Locale): Promise<ProjectPageVM | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.projects, Tags.project(slug), Tags.media);
  if (!(await pageIsLive("projects"))) return null;
  const p = await orNull(sdk.public.projects.bySlug(slug, locale));
  if (!p || !hasCaseStudy(p)) return null;
  const [shell, media] = await Promise.all([base(locale), mediaIndex([p.coverId])]);
  const body = await renderMarkdown(p.bodyMd);
  const card = projectCardVM(p, media, locale);
  const bnProject = locale === "bn" ? p : await orNull(sdk.public.projects.bySlug(slug, "bn"));
  return ProjectPageVM.parse({
    ...shell,
    seo: await seo(
      locale,
      (s) =>
        s
          .path(`/projects/${slug}`)
          .title(p.title)
          .description(p.summary)
          .image(card.cover?.src ?? null),
      { translated: withBangla(!!bnProject && !bnProject.fallback), fallback: p.fallback },
    ),
    project: card,
    bodyMd: p.bodyMd,
    bodyHtml: body.html,
    toc: body.toc,
    gallery: [],
    stars: p.stars,
    backHref: localePath(locale, "/projects"),
  });
}

export async function getBlogPage(locale: Locale, tag: string | null): Promise<BlogPageVM | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.articles);
  if (!(await pageIsLive("blog"))) return null;
  const [shell, page, all] = await Promise.all([
    base(locale),
    listPosts(locale, 50, 0, tag ?? undefined),
    listPosts(locale, 50, 0),
  ]);
  const own = page.items.filter((a) => a.source === "own");
  const tags = [...new Set(all.items.flatMap((a) => a.tags))].sort();
  return BlogPageVM.parse({
    ...shell,
    seo: await seo(locale, (s) =>
      s
        .path("/blog")
        .title(labels(locale).blog)
        .description(labels(locale).blogLede)
        .noindex(tag !== null),
    ),
    posts: own.map((a) => articleCardVM(a, locale)),
    tags: tags.map((t) => ({
      label: t,
      href: `${localePath(locale, "/blog")}?tag=${encodeURIComponent(t)}`,
    })),
    activeTag: tag,
    rssHref: localePath(locale, "/rss.xml"),
    emptyNote:
      all.items.filter((a) => a.source === "own").length < 3 ? labels(locale).blogEmpty : null,
  });
}

export async function postSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.articles);
  const page = await listPosts("en", 50, 0);
  return page.items.filter((a) => a.source === "own").map((a) => a.slug);
}

export async function getArticlePage(slug: string, locale: Locale): Promise<ArticlePageVM | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.articles, Tags.article(slug), Tags.media);
  if (!(await pageIsLive("blog"))) return null;
  const a = await orNull(sdk.public.articles.bySlug(slug, locale));
  if (!a || a.source !== "own") return null;
  const [shell, media, defaults, list] = await Promise.all([
    base(locale),
    mediaIndex([a.coverId]),
    seoDefaults(),
    listPosts(locale, 50, 0),
  ]);
  const body = await renderMarkdown(a.bodyMd);
  const own = list.items.filter((x) => x.source === "own");
  const i = own.findIndex((x) => x.slug === slug);
  const link = (x: (typeof own)[number] | undefined) =>
    x ? { label: x.title, href: localePath(locale, `/blog/${x.slug}`) } : null;
  const cover = image(media, a.coverId);
  const other: Locale = locale === "bn" ? "en" : "bn";
  const otherRow = await orNull(sdk.public.articles.bySlug(slug, other));
  const translated: Locale[] = [
    ...(a.fallback ? [] : [locale]),
    ...(otherRow && !otherRow.fallback ? [other] : []),
  ];
  const url = `${defaults.url.replace(/\/$/, "")}${localePath(locale, `/blog/${slug}`)}`;
  return ArticlePageVM.parse({
    ...shell,
    seo: await seo(
      locale,
      (s) =>
        s
          .path(`/blog/${slug}`)
          .title(a.title)
          .description(a.excerpt)
          .image(cover?.src ?? null)
          .noindex(a.fallback)
          .article({
            headline: a.title,
            datePublished: a.publishedAt ?? new Date(0),
            author: defaults.siteName,
          }),
      { translated, fallback: a.fallback },
    ),
    article: articleCardVM(a, locale),
    bodyMd: a.bodyMd,
    bodyHtml: body.html,
    toc: body.toc,
    share: shareLinks(url, a.title, locale),
    cover,
    fallback: a.fallback,
    backHref: localePath(locale, "/blog"),
    newer: i > 0 ? link(own[i - 1]) : null,
    older: i >= 0 ? link(own[i + 1]) : null,
  });
}

export async function getContactPage(locale: Locale): Promise<ContactPageVM | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags, Tags.socials);
  if (!(await pageIsLive("contact"))) return null;
  const [shell, socials] = await Promise.all([base(locale), sdk.public.profile.socialLinks()]);
  return ContactPageVM.parse({
    ...shell,
    seo: await seo(locale, (s) =>
      s.path("/contact").title(labels(locale).contact).description(labels(locale).contactIntro),
    ),
    intro: labels(locale).contactIntro,
    links: socials
      .filter((l) => l.platform === "linkedin" || l.platform === "github")
      .map(socialVM),
    turnstileSiteKey: env.TURNSTILE_SITE_KEY,
  });
}

/** Search results aren't cached per query; the page shell is. */
export async function getSearchPage(locale: Locale, query: string): Promise<SearchPageVM | null> {
  await connection(); // per-request: results depend on the query and the clock
  if (!(await pageIsLive("search"))) return null;
  const q = query.trim().slice(0, 100);
  const [shell, hits] = await Promise.all([
    base(locale),
    q.length >= 2 ? sdk.public.search({ q, locale, limit: 20 }) : Promise.resolve([]),
  ]);
  return SearchPageVM.parse({
    ...shell,
    seo: await seo(locale, (s) => s.path("/search").title(labels(locale).search).noindex()),
    query: q,
    hits: hits.map((h) => searchHitVM(h, locale)),
    popular: [
      { label: labels(locale).projects, href: localePath(locale, "/projects") },
      { label: labels(locale).blog, href: localePath(locale, "/blog") },
      { label: labels(locale).about, href: localePath(locale, "/about") },
    ],
  });
}

export async function getNotFound(locale: Locale): Promise<NotFoundVM> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.site, Tags.flags);
  const shell = await base(locale);
  const t = labels(locale);
  return NotFoundVM.parse({
    ...shell,
    links: [
      { label: t.home, href: localePath(locale, "/") },
      ...shell.nav.primary.map((n) => ({ label: n.label, href: n.href })),
    ],
  });
}
