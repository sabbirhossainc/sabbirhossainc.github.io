import { describe, expect, it } from "vitest";
import { handleRevalidate, MAX_TAGS } from "../src/server/revalidate";

const SECRET = "s3cret";
const URL_ = "http://localhost/api/revalidate";

function call(init: RequestInit & { json?: unknown } = {}) {
  const expired: string[] = [];
  const { json, ...rest } = init;
  const req = new Request(URL_, {
    method: "POST",
    headers: { authorization: `Bearer ${SECRET}`, "content-type": "application/json" },
    ...(json !== undefined ? { body: JSON.stringify(json) } : {}),
    ...rest,
  });
  return handleRevalidate(req, { secret: SECRET, expire: (t) => expired.push(t) }).then((res) => ({
    res,
    expired,
  }));
}

describe("POST /api/revalidate", () => {
  it("expires each named tag once and answers 204", async () => {
    const { res, expired } = await call({ json: { tags: ["articles", "article:x", "articles"] } });
    expect(res.status).toBe(204);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(expired).toEqual(["articles", "article:x"]);
  });

  it("refuses a missing or wrong secret without touching the cache", async () => {
    for (const authorization of ["", "Bearer nope", `Basic ${SECRET}`, SECRET]) {
      const { res, expired } = await call({
        headers: { authorization, "content-type": "application/json" },
        json: { tags: ["articles"] },
      });
      expect(res.status).toBe(401);
      expect(expired).toEqual([]);
    }
  });

  it("refuses a malformed body without touching the cache", async () => {
    const bodies: unknown[] = [
      {},
      { tags: [] },
      { tags: "articles" },
      { tags: [1, 2] },
      { tags: [""] },
      { tags: ["x".repeat(129)] },
      { tags: Array.from({ length: MAX_TAGS + 1 }, (_, i) => `t${i}`) },
      null,
    ];
    for (const json of bodies) {
      const { res, expired } = await call({ json });
      expect(res.status, JSON.stringify(json)).toBe(400);
      expect(expired).toEqual([]);
    }
    const { res } = await call({ body: "not json" });
    expect(res.status).toBe(400);
  });

  it("answers 405 to other methods", async () => {
    const { res, expired } = await call({ method: "GET" });
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("POST");
    expect(expired).toEqual([]);
  });
});
