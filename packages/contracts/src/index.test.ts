import { describe, expect, it } from "vitest";
import * as f from "./fixtures";
import { articleCardFixtures, homePageFixture, projectCardFixtures } from "./fixtures";
import * as c from "./index";
import { ArticleCardVM, HomePageVM, ProjectCardVM, SectionBlock } from "./index";

describe("contracts", () => {
  it("fixtures satisfy their schemas", () => {
    expect(() => HomePageVM.parse(homePageFixture)).not.toThrow();
    projectCardFixtures.forEach((p) => ProjectCardVM.parse(p));
    articleCardFixtures.forEach((a) => ArticleCardVM.parse(a));
  });

  it("every page fixture satisfies its page VM", () => {
    c.AboutPageVM.parse(f.aboutPageFixture);
    c.ProjectsPageVM.parse(f.projectsPageFixture);
    c.ProjectPageVM.parse(f.projectPageFixture);
    c.BlogPageVM.parse(f.blogPageFixture);
    c.ArticlePageVM.parse(f.articlePageFixture);
    c.ContactPageVM.parse(f.contactPageFixture);
    c.SearchPageVM.parse(f.searchPageFixture);
    c.NotFoundVM.parse(f.notFoundFixture);
    c.ArticlesPageVM.parse(f.articlesPageFixture);
    c.TalksPageVM.parse(f.talksPageFixture);
    c.CoursesPageVM.parse(f.coursesPageFixture);
    c.CoursePageVM.parse(f.coursePageFixture);
    c.LessonPageVM.parse(f.lessonPageFixture);
    c.CommunityPageVM.parse(f.communityPageFixture);
    c.AwardsPageVM.parse(f.awardsPageFixture);
    c.PressPageVM.parse(f.pressPageFixture);
    c.ComingSoonPageVM.parse(f.comingSoonPageFixture);
  });

  it("parses the 1.2.0 home sections", () => {
    c.SectionBlock.parse({ key: "videos-en", title: null, vm: f.videoFixtures });
    c.SectionBlock.parse({ key: "latest-talks", title: "Talks", vm: f.talkFixtures });
    c.SectionBlock.parse({
      key: "external-articles",
      title: null,
      vm: f.articlesPageFixture.articles,
    });
  });

  it("rejects a section whose VM does not match its key", () => {
    const bad = { key: "hero", title: null, vm: { items: [] } };
    expect(SectionBlock.safeParse(bad).success).toBe(false);
  });

  it("a private project carries no source URL", () => {
    const priv = projectCardFixtures.find((p) => p.source?.kind === "private");
    expect(priv?.source).toEqual({ kind: "private" });
  });
});
