import { describe, expect, it } from "vitest";
import { BlockRegistry, PageBuilder } from "./page";
import { SeoBuilder } from "./seo";

const defaults = {
  siteName: "Md. Sabbir Hossain",
  title: "Md. Sabbir Hossain · Full-stack Developer",
  description: "Full-stack developer in Dhaka.",
  url: "https://sabbirhossain.dev",
};

describe("SeoBuilder", () => {
  it("defaults for the home page", () => {
    const m = new SeoBuilder(defaults).build();
    expect(m).toMatchObject({
      title: defaults.title,
      canonical: "https://sabbirhossain.dev/",
      noindex: false,
    });
    expect(m.alternates).toEqual({
      en: "https://sabbirhossain.dev/",
      "x-default": "https://sabbirhossain.dev/",
    });
  });

  it("Bangla page with a translation gets /bn canonical and both hreflangs", () => {
    const m = new SeoBuilder(defaults)
      .path("/blog/hello")
      .locale("bn", ["en", "bn"])
      .title("Hello")
      .image("/og/hello.png")
      .build();
    expect(m.title).toBe("Hello · Md. Sabbir Hossain");
    expect(m.canonical).toBe("https://sabbirhossain.dev/bn/blog/hello");
    expect(m.alternates).toEqual({
      en: "https://sabbirhossain.dev/blog/hello",
      bn: "https://sabbirhossain.dev/bn/blog/hello",
      "x-default": "https://sabbirhossain.dev/blog/hello",
    });
    expect(m.openGraph).toEqual({
      type: "website",
      image: "https://sabbirhossain.dev/og/hello.png",
      locale: "bn_BD",
    });
  });

  it("uses the default image only when the page sets none", () => {
    const base = () => new SeoBuilder(defaults).defaultImage("/uploads/me.webp");
    expect(base().build().openGraph.image).toBe("https://sabbirhossain.dev/uploads/me.webp");
    expect(base().image(null).build().openGraph.image).toBe(
      "https://sabbirhossain.dev/uploads/me.webp",
    );
    expect(base().image("/uploads/cover.webp").build().openGraph.image).toBe(
      "https://sabbirhossain.dev/uploads/cover.webp",
    );
    expect(new SeoBuilder(defaults).build().openGraph.image).toBeNull();
  });

  it("adds Person and BlogPosting JSON-LD and trims long descriptions", () => {
    const m = new SeoBuilder(defaults)
      .description("x".repeat(300))
      .person({
        name: "Md. Sabbir Hossain",
        jobTitle: "Full-stack Developer",
        sameAs: ["https://github.com/sabbirhossainc"],
        worksFor: "Techgeen",
      })
      .article({
        headline: "Hi",
        datePublished: new Date("2026-12-09T00:00:00Z"),
        author: "Md. Sabbir Hossain",
      })
      .build();
    expect(m.description.length).toBe(158);
    expect(m.jsonLd.map((j) => j["@type"])).toEqual(["Person", "BlogPosting"]);
    expect(m.openGraph.type).toBe("article");
  });
});

describe("PageBuilder", () => {
  const sec = (key: string, sort: number, visible = true) => ({
    key,
    page: "/",
    titleOverride: null,
    visible,
    sort,
  });

  it("renders registered, visible, non-empty blocks in order", async () => {
    const reg = new BlockRegistry()
      .register("home.hero", async () => ({ name: "S" }))
      .register("home.posts", async () => [])
      .register("home.projects", async (ctx) => [ctx.locale]);
    const blocks = await new PageBuilder(reg).build(
      [
        sec("home.projects", 2),
        sec("home.hero", 0),
        sec("home.posts", 1),
        sec("home.unknown", 3),
        sec("home.talks", 4, false),
      ],
      { locale: "bn", isOwner: false },
    );
    expect(blocks).toEqual([
      { key: "home.hero", title: null, data: { name: "S" } },
      { key: "home.projects", title: null, data: ["bn"] },
    ]);
  });

  it("drops blocks whose flag is off and refuses duplicate registration", async () => {
    const reg = new BlockRegistry().register("home.talks", async () => [1]);
    expect(() => reg.register("home.talks", async () => null)).toThrow();
    const blocks = await new PageBuilder(reg, { blockFlag: (k) => k !== "home.talks" }).build(
      [sec("home.talks", 0)],
      {
        locale: "en",
        isOwner: true,
      },
    );
    expect(blocks).toEqual([]);
  });
});
