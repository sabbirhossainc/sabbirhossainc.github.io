import type { Locale } from "@portfolio/portfolio-sdk";
import {
  describeRepositoryContract,
  type Fixture,
  fixture,
} from "@portfolio/portfolio-sdk/testing";
import { migrate } from "drizzle-orm/libsql/migrator";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createDb, type Db } from "../client";
import * as s from "../schema";
import { DrizzleRateLimiter } from "./ops";
import { drizzleRepos } from "./index";

const migrationsFolder = fileURLToPath(new URL("../../drizzle", import.meta.url));

const each = <T>(i18n: Partial<Record<Locale, T>>) =>
  (Object.entries(i18n) as [Locale, T][]).filter(([, v]) => v);

/** Loads the SDK's shared fixture into a fresh migrated SQLite database. */
async function loadFixture(db: Db, f: Fixture) {
  const t = new Date("2026-01-01T00:00:00Z");
  await db.insert(s.user).values({
    id: f.owner.userId,
    name: "Owner",
    email: f.owner.email,
    createdAt: t,
    updatedAt: t,
  });
  await db.insert(s.session).values({
    id: f.owner.sessionId,
    token: "tok",
    userId: f.owner.userId,
    expiresAt: new Date("2030-01-01"),
    createdAt: t,
    updatedAt: t,
  });
  await db.insert(s.account).values({
    id: "acc_1",
    accountId: f.owner.githubId,
    providerId: "github",
    userId: f.owner.userId,
    createdAt: t,
    updatedAt: t,
  });

  await db.insert(s.profile).values({ id: f.profile.id, openToWork: f.profile.openToWork });
  for (const [locale, p] of each(f.profile.i18n)) {
    const { knownFor, ...rest } = p;
    await db
      .insert(s.profileI18n)
      .values({ id: f.profile.id, locale, ...rest, knownForJson: knownFor });
  }
  await db.insert(s.socialLink).values(f.socials);
  for (const { i18n, ...e } of f.experience) {
    await db.insert(s.experience).values(e);
    for (const [locale, x] of each(i18n)) {
      const { bullets, ...rest } = x;
      await db.insert(s.experienceI18n).values({ id: e.id, locale, ...rest, bulletsJson: bullets });
    }
  }
  for (const { i18n, ...e } of f.education) {
    await db.insert(s.education).values(e);
    for (const [locale, x] of each(i18n))
      await db.insert(s.educationI18n).values({ id: e.id, locale, ...x });
  }
  for (const { i18n, skills, ...g } of f.skillGroups) {
    await db.insert(s.skillGroup).values(g);
    for (const [locale, x] of each(i18n))
      await db.insert(s.skillGroupI18n).values({ id: g.id, locale, ...x });
    for (const k of skills) await db.insert(s.skill).values({ ...k, groupId: g.id });
  }
  for (const { base, i18n } of f.projects) {
    const { languages, topics, lockedFields, ...rest } = base;
    await db.insert(s.project).values({
      ...rest,
      languagesJson: languages,
      topicsJson: topics,
      lockedFieldsJson: lockedFields,
    });
    for (const [locale, x] of each(i18n))
      await db.insert(s.projectI18n).values({ id: base.id, locale, ...x });
  }
  const repos = drizzleRepos(db);
  for (const a of f.articles) {
    await db.insert(s.article).values(a.base);
    for (const [locale, x] of each(a.i18n))
      await db.insert(s.articleI18n).values({ id: a.base.id, locale, ...x });
    await repos.articles.setTags(a.base.id, a.tags);
  }
  await db.insert(s.featureFlag).values(f.flags);
  await db.insert(s.section).values(f.sections);
  const g = f.growth;
  await db.insert(s.video).values(g.videos);
  await db.insert(s.talk).values(g.talks);
  await db.insert(s.course).values(g.courses);
  await db.insert(s.lesson).values(g.lessons);
  await db.insert(s.award).values(g.awards);
  await db.insert(s.pressMention).values(g.press);
  await db.insert(s.communityRole).values(g.community);
  for (const [key, value] of Object.entries(f.settings))
    await db.insert(s.setting).values({ key, value });
}

async function freshDb() {
  // Each client gets its own private in-memory database.
  const db = createDb({ url: "file::memory:" });
  await migrate(db, { migrationsFolder });
  return db;
}

describeRepositoryContract("drizzle (SQLite)", async () => {
  const db = await freshDb();
  await loadFixture(db, fixture);
  return drizzleRepos(db);
});

describe("DrizzleRateLimiter", () => {
  it("counts within a window and resets after it", async () => {
    let now = new Date("2026-12-09T00:00:00Z");
    const l = new DrizzleRateLimiter(await freshDb(), () => now);
    expect(await l.consume("k", 2, 1000)).toBe(true);
    expect(await l.consume("k", 2, 1000)).toBe(true);
    expect(await l.consume("k", 2, 1000)).toBe(false);
    now = new Date(now.getTime() + 1001);
    expect(await l.consume("k", 2, 1000)).toBe(true);
    await l.reset("k");
    expect(await l.consume("k", 1, 1000)).toBe(true);
  });
});
