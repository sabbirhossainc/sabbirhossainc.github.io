import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/libsql/migrator";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { createDb } from "../client";
import * as s from "../schema";
import { seed } from "./index";

const migrationsFolder = fileURLToPath(new URL("../../drizzle", import.meta.url));
const db = createDb({ url: "file::memory:" });

beforeAll(async () => {
  await migrate(db, { migrationsFolder });
});

describe("seed", () => {
  it("inserts the CV content, then nothing on a second run", async () => {
    const first = await seed(db);
    expect(first.inserted).toBeGreaterThan(100);
    const second = await seed(db);
    expect(second.inserted).toBe(0);
  });

  it("keeps edits made after seeding", async () => {
    await db
      .update(s.projectI18n)
      .set({ title: "Edited" })
      .where(sql`id = 'prj_blog-post'`);
    await seed(db);
    const [row] = await db
      .select()
      .from(s.projectI18n)
      .where(sql`id = 'prj_blog-post'`);
    expect(row?.title).toBe("Edited");
  });

  it("features exactly five projects, ranked 1–5", async () => {
    const rows = await db
      .select({ r: s.project.featuredRank })
      .from(s.project)
      .where(sql`featured_rank is not null`);
    expect(rows.map((r) => r.r).sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it("seeds 8 skill groups and a hidden-by-default course page", async () => {
    const groups = await db.select().from(s.skillGroup);
    expect(groups).toHaveLength(8);
    const [courses] = await db
      .select()
      .from(s.featureFlag)
      .where(sql`key = 'page.courses'`);
    expect(courses?.state).toBe("hidden");
  });

  it("seeds Bangla for the profile, career, skill groups and the featured five only", async () => {
    const bn = (t: typeof s.projectI18n | typeof s.profileI18n | typeof s.skillGroupI18n) =>
      db
        .select()
        .from(t)
        .where(sql`locale = 'bn'`);
    expect(await bn(s.profileI18n)).toHaveLength(1);
    expect(await bn(s.skillGroupI18n)).toHaveLength(8);
    const projects = await bn(s.projectI18n);
    expect(projects.map((p) => p.id).sort()).toEqual(
      [
        "prj_ai-studio",
        "prj_car-reservation-invoice",
        "prj_cognition-x",
        "prj_dua-rakaah",
        "prj_photo-booth",
      ].sort(),
    );
  });

  it("stores no phone number anywhere in the seeded text", async () => {
    const dump = JSON.stringify([
      await db.select().from(s.profileI18n),
      await db.select().from(s.experienceI18n),
      await db.select().from(s.socialLink),
      await db.select().from(s.projectI18n),
      await db.select().from(s.educationI18n),
    ]);
    expect(dump).not.toMatch(/\+?880|01[3-9]\d{8}/);
  });
});
