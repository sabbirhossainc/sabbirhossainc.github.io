import { describe, expect, it } from "vitest";
import {
  CacheRefreshFailed,
  collectRefreshFailures,
  HttpCacheInvalidator,
} from "../src/server/cache";

type Call = { url: string; auth: string | null; tags: string[] };

/** A fetch stub that answers each call with the next status (or throws for "down"). */
function stubFetch(answers: (number | "down")[]) {
  const calls: Call[] = [];
  const fetch = (async (url: string, init: RequestInit) => {
    calls.push({
      url,
      auth: new Headers(init.headers).get("authorization"),
      tags: JSON.parse(String(init.body)).tags,
    });
    const a = answers.shift() ?? 204;
    if (a === "down") throw new TypeError("fetch failed");
    return new Response(null, { status: a });
  }) as unknown as typeof globalThis.fetch;
  return { fetch, calls };
}

const make = (answers: (number | "down")[]) => {
  const s = stubFetch(answers);
  const inv = new HttpCacheInvalidator({
    endpoint: "http://pub/api/revalidate",
    secret: "k",
    fetch: s.fetch,
  });
  return { inv, calls: s.calls };
};

describe("HttpCacheInvalidator", () => {
  it("posts the deduplicated tags with the secret", async () => {
    const { inv, calls } = make([204]);
    await inv.invalidate("articles", "article:x", "articles");
    expect(calls).toEqual([
      { url: "http://pub/api/revalidate", auth: "Bearer k", tags: ["articles", "article:x"] },
    ]);
  });

  it("does nothing for no tags", async () => {
    const { inv, calls } = make([]);
    await inv.invalidate();
    expect(calls).toHaveLength(0);
  });

  it("succeeds on the retry without an error", async () => {
    const { inv, calls } = make(["down", 204]);
    await expect(inv.invalidate("flags")).resolves.toBeUndefined();
    expect(calls).toHaveLength(2);
  });

  it("throws a typed error with the tags after the retry fails", async () => {
    const { inv } = make([500, "down"]);
    const err = await inv.invalidate("flags", "site").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CacheRefreshFailed);
    expect((err as CacheRefreshFailed).tags).toEqual(["flags", "site"]);
  });

  it("collects the failure instead of throwing inside an action scope", async () => {
    const { inv } = make([500, 500]);
    const { value, failedTags } = await collectRefreshFailures(async () => {
      await inv.invalidate("projects");
      return "saved";
    });
    expect(value).toBe("saved");
    expect(failedTags).toEqual(["projects"]);
  });

  it("sends at most 50 tags per request", async () => {
    const { inv, calls } = make([]);
    await inv.invalidate(...Array.from({ length: 120 }, (_, i) => `t${i}`));
    expect(calls.map((c) => c.tags.length)).toEqual([50, 50, 20]);
  });
});
