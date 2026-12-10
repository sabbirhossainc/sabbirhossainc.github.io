import type { TrackedEvent } from "@portfolio/portfolio-sdk";
import { migrate } from "drizzle-orm/libsql/migrator";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createDb } from "../client";
import * as s from "../schema";
import {
  DrizzleAnalyticsStore,
  DrizzleIntegrationTokenRepo,
  DrizzleOwnAnalytics,
} from "./analytics";
import { DrizzleEventSink } from "./ops";

const migrationsFolder = fileURLToPath(new URL("../../drizzle", import.meta.url));
async function freshDb() {
  const db = createDb({ url: "file::memory:" });
  await migrate(db, { migrationsFolder });
  return db;
}
const NOW = new Date("2026-12-10T12:00:00Z");
const ev = (at: string, over: Partial<TrackedEvent> & { visitorHash: string }): TrackedEvent => ({
  at: new Date(at),
  type: "pageview",
  path: "/",
  locale: "en",
  refHost: null,
  country: "BD",
  device: "desktop",
  browser: "Chrome",
  sessionHash: over.visitorHash,
  ...over,
});

describe("own analytics", () => {
  it("summarises, ranks, rolls up a day idempotently and prunes old events", async () => {
    const db = await freshDb();
    const sink = new DrizzleEventSink(db);
    for (const e of [
      ev("2026-12-09T10:00:00Z", { visitorHash: "a" }),
      ev("2026-12-09T11:00:00Z", {
        visitorHash: "b",
        path: "/blog",
        refHost: "news.ycombinator.com",
      }),
      ev("2026-12-09T11:05:00Z", { visitorHash: "b", path: "/blog", type: "read" }),
      ev("2026-12-09T12:00:00Z", { visitorHash: "a", path: "/blog" }),
      ev("2026-08-01T12:00:00Z", { visitorHash: "old" }),
    ])
      await sink.record(e);
    const range = {
      from: new Date("2026-12-09T00:00:00Z"),
      to: new Date("2026-12-09T23:59:59Z"),
      tz: "UTC",
    };
    const own = new DrizzleOwnAnalytics(db, () => NOW);
    expect(await own.summary(range)).toEqual({ views: 3, visitors: 2 });
    expect(await own.top(range, "path", 5)).toEqual([
      { key: "/blog", value: 2 },
      { key: "/", value: 1 },
    ]);
    expect(await own.top(range, "referrer", 5)).toContainEqual({
      key: "news.ycombinator.com",
      value: 1,
    });
    expect((await own.series(range, "day"))[0]).toMatchObject({ t: "2026-12-09", views: 3 });

    const store = new DrizzleAnalyticsStore(db);
    expect(await store.rollup("2026-12-09")).toBe(2);
    expect(await store.rollup("2026-12-09")).toBe(2);
    const daily = await db.select().from(s.analyticsDaily);
    expect(daily).toHaveLength(2);
    expect(daily.find((d) => d.path === "/blog")).toMatchObject({
      views: 2,
      visitors: 2,
      reads: 1,
    });
    expect((await store.activity(range)).read).toBe(1);

    expect(await store.prune(new Date("2026-09-11T00:00:00Z"))).toBe(1);
    expect(await db.select().from(s.analyticsEvent)).toHaveLength(4);
  });
});

describe("DrizzleIntegrationTokenRepo", () => {
  it("keeps one token per provider and tracks use", async () => {
    const repo = new DrizzleIntegrationTokenRepo(await freshDb());
    const row = (id: string, last4: string) => ({
      id,
      provider: "vercel" as const,
      tokenEnc: `sealed-${last4}`,
      last4,
      scopeNote: "",
      expiresAt: null,
    });
    await repo.save(row("tok_a", "1111"));
    await repo.save(row("tok_b", "2222"));
    expect((await repo.list()).map((r) => r.last4)).toEqual(["2222"]);
    await repo.touch("tok_b", NOW);
    expect((await repo.byProvider("vercel"))?.lastUsedAt).toEqual(NOW);
    expect(await repo.byProvider("netlify")).toBeNull();
    await repo.remove("tok_b");
    expect(await repo.list()).toEqual([]);
  });
});
