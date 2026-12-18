import { beforeEach, describe, expect, it, vi } from "vitest";

const recorded: unknown[] = [];
vi.mock("../src/server/container", () => ({
  auditLog: () => ({ record: async (e: unknown) => void recorded.push(e) }),
}));

const { HttpCacheInvalidator } = await import("../src/server/cache");
const { REFRESH_WARNING, toResult } = await import("../src/server/admin/result");

const failing = new HttpCacheInvalidator({
  endpoint: "http://pub/api/revalidate",
  secret: "k",
  fetch: (async () => new Response(null, { status: 503 })) as unknown as typeof fetch,
});
const working = new HttpCacheInvalidator({
  endpoint: "http://pub/api/revalidate",
  secret: "k",
  fetch: (async () => new Response(null, { status: 204 })) as unknown as typeof fetch,
});

describe("admin toResult and the public cache refresh", () => {
  beforeEach(() => void (recorded.length = 0));

  it("keeps the saved result, audits the failed refresh and warns", async () => {
    const r = await toResult(async () => {
      // A use case: write, then invalidate (afterWrite), then return the id.
      await failing.invalidate("articles", "article:x");
      return { id: "01ABC" };
    });
    expect(r).toEqual({ ok: true, data: { id: "01ABC" }, warning: REFRESH_WARNING });
    expect(recorded).toEqual([
      {
        actorId: null,
        action: "cache.refresh_failed",
        entity: "cache",
        entityId: null,
        diff: { tags: ["articles", "article:x"] },
      },
    ]);
  });

  it("adds nothing when the refresh works", async () => {
    const r = await toResult(async () => {
      await working.invalidate("articles");
      return null;
    });
    expect(r).toEqual({ ok: true, data: null });
    expect(recorded).toEqual([]);
  });

  it("leaves failed actions alone", async () => {
    const r = await toResult(async () => {
      throw new Error("boom");
    });
    expect(r.ok).toBe(false);
    expect(recorded).toEqual([]);
  });
});
