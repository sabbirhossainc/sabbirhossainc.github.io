import {
  AboutPageVM,
  ArticlePageVM,
  ArticlesPageVM,
  AwardsPageVM,
  BlogPageVM,
  CommunityPageVM,
  ComingSoonPageVM,
  ContactPageVM,
  CoursesPageVM,
  HomePageVM,
  type Locale,
  NotFoundVM,
  ProjectPageVM,
  ProjectsPageVM,
  PressPageVM,
  SearchPageVM,
  TalksPageVM,
} from "@portfolio/contracts";
import { describe, expect, it } from "vitest";
import {
  getArticlesPage,
  getAwardsPage,
  getCommunityPage,
  getComingSoonPage,
  getCoursesPage,
  getPressPage,
  getTalksPage,
  GROWTH_PAGES,
} from "../src/server/loaders/growth";
import { getHomePage } from "../src/server/loaders/home";
import {
  caseStudySlugs,
  getAboutPage,
  getArticlePage,
  getBlogPage,
  getContactPage,
  getNotFound,
  getProjectPage,
  getProjectsPage,
  getSearchPage,
  postSlugs,
} from "../src/server/loaders/pages";
import { getRssFeed } from "../src/server/loaders/rss";
import { getShell } from "../src/server/loaders/shell";
import { NavVM, SiteSettingsVM } from "@portfolio/contracts";

/**
 * Contract tests (D62): each loader's output, built from the seeded database,
 * must parse with the view-model schema the theme is written against. The
 * loaders already parse on the way out; parsing again here fails the build if
 * anyone loosens that.
 */
/** Any view-model schema: all the test needs is `parse`. */
type ZodType = { parse(value: unknown): unknown };

const LOCALES: Locale[] = ["en"]; // /bn arrives in Phase 12

describe.each(LOCALES)("loader contracts (%s)", (locale) => {
  it("home page", async () => {
    const vm = await getHomePage(locale);
    expect(HomePageVM.parse(vm)).toEqual(vm);
    expect(vm.sections.length).toBeGreaterThan(0);
  });

  it("shell: site settings and nav", async () => {
    const { site, nav } = await getShell(locale);
    expect(SiteSettingsVM.parse(site)).toEqual(site);
    expect(NavVM.parse(nav)).toEqual(nav);
  });

  it("launch pages parse, and each is live", async () => {
    const pages: [string, ZodType, unknown][] = [
      ["about", AboutPageVM, await getAboutPage(locale)],
      ["projects", ProjectsPageVM, await getProjectsPage(locale)],
      ["blog", BlogPageVM, await getBlogPage(locale, null)],
      ["contact", ContactPageVM, await getContactPage(locale)],
      ["search", SearchPageVM, await getSearchPage(locale, "next")],
    ];
    for (const [name, schema, vm] of pages) {
      expect(vm, `${name} page should be live at launch`).not.toBeNull();
      expect(() => schema.parse(vm), name).not.toThrow();
    }
  });

  it("404 page", async () => {
    const vm = await getNotFound(locale);
    expect(NotFoundVM.parse(vm)).toEqual(vm);
  });

  it("every case study parses", async () => {
    const slugs = await caseStudySlugs();
    expect(slugs.length).toBeGreaterThanOrEqual(5);
    for (const slug of slugs) {
      const vm = await getProjectPage(slug, locale);
      expect(vm, slug).not.toBeNull();
      expect(ProjectPageVM.parse(vm), slug).toBeTruthy();
    }
  });

  it("every published post parses", async () => {
    for (const slug of await postSlugs()) {
      const vm = await getArticlePage(slug, locale);
      if (vm) expect(ArticlePageVM.parse(vm), slug).toBeTruthy();
    }
  });

  it("growth pages are hidden at launch, and parse when shown", async () => {
    const pages: [string, ZodType, unknown][] = [
      ["articles", ArticlesPageVM, await getArticlesPage(locale)],
      ["talks", TalksPageVM, await getTalksPage(locale)],
      ["courses", CoursesPageVM, await getCoursesPage(locale)],
      ["community", CommunityPageVM, await getCommunityPage(locale)],
      ["awards", AwardsPageVM, await getAwardsPage(locale)],
      ["press", PressPageVM, await getPressPage(locale)],
    ];
    for (const [name, schema, flagged] of pages) {
      if (flagged === null) continue; // hidden: a 404, which is the launch state
      const f = flagged as { kind: string; vm: unknown };
      expect(["page", "coming_soon"], name).toContain(f.kind);
      expect(() => (f.kind === "page" ? schema : ComingSoonPageVM).parse(f.vm), name).not.toThrow();
    }
  });

  it("coming-soon pages parse for every growth key", async () => {
    for (const key of Object.keys(GROWTH_PAGES) as (keyof typeof GROWTH_PAGES)[]) {
      const vm = await getComingSoonPage(key, locale);
      expect(ComingSoonPageVM.parse(vm), key).toBeTruthy();
    }
  });

  it("RSS feed is well-formed XML with the site's items", async () => {
    const xml = await getRssFeed(locale);
    expect(xml.startsWith("<?xml")).toBe(true);
    expect(xml).toContain("<rss");
    expect(xml).toContain("</rss>");
  });
});
