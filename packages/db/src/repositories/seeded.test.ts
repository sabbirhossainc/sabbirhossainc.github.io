import { createPortfolioClient } from "@portfolio/portfolio-sdk";
import { memoryDeps } from "@portfolio/portfolio-sdk/testing";
import { migrate } from "drizzle-orm/libsql/migrator";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { createDb } from "../client";
import { seed } from "../seed";
import { drizzleRepos } from "./index";

/** The SDK reading the real CV seed through the Drizzle adapters. */
const db = createDb({ url: "file::memory:" });
const { deps } = memoryDeps();
const sdk = createPortfolioClient({ ...deps, repos: drizzleRepos(db) });

beforeAll(async () => {
  await migrate(db, { migrationsFolder: fileURLToPath(new URL("../../drizzle", import.meta.url)) });
  await seed(db);
});

describe("SDK over the seeded database", () => {
  it("serves the profile with the agreed title", async () => {
    const p = await sdk.public.profile.get("en");
    expect(p).toMatchObject({
      name: "Md. Sabbir Hossain",
      headline: "Full-stack Developer",
      fallback: false,
    });
  });

  it("serves the featured five in rank order", async () => {
    const f = await sdk.public.projects.featured("en");
    expect(f.map((p) => p.featuredRank)).toEqual([1, 2, 3, 4, 5]);
    expect(f[0]?.slug).toMatch(/dua/);
  });

  it("serves the seeded Bangla, and English for what has no Bangla yet", async () => {
    const bn = await sdk.public.profile.experience("bn");
    expect(bn.length).toBeGreaterThan(0);
    expect(bn.every((e) => e.locale === "bn" && !e.fallback)).toBe(true);
    const projects = await sdk.public.projects.list("bn");
    const rest = projects.filter((p) => p.featuredRank === null);
    expect(rest.length).toBeGreaterThan(0);
    expect(rest.every((p) => p.fallback && p.locale === "en")).toBe(true);
  });

  it("keeps the home sections ordered and the off ones out", async () => {
    const keys = (await sdk.public.sections.list("/")).map((s) => s.key);
    expect(keys[0]).toBe("home.hero");
    expect(keys).not.toContain("home.talks");
  });

  it("hides courses and previews Bangla", async () => {
    expect(await sdk.public.flags.state("page.courses")).toBe("hidden");
    expect(await sdk.public.flags.state("locale.bn")).toBe("preview");
  });

  it("finds Commerzoo as a private-repo project", async () => {
    const c = await sdk.public.projects.bySlug("commerzoo", "en");
    expect(c).toMatchObject({ repoPrivate: true, sourceUrl: null });
  });
});
