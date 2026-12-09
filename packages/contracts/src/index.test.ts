import { describe, expect, it } from "vitest";
import { articleCardFixtures, homePageFixture, projectCardFixtures } from "./fixtures";
import { ArticleCardVM, HomePageVM, ProjectCardVM, SectionBlock } from "./index";

describe("contracts", () => {
  it("fixtures satisfy their schemas", () => {
    expect(() => HomePageVM.parse(homePageFixture)).not.toThrow();
    projectCardFixtures.forEach((p) => ProjectCardVM.parse(p));
    articleCardFixtures.forEach((a) => ArticleCardVM.parse(a));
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
