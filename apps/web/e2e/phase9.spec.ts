import { expect, test } from "@playwright/test";
import { withDb } from "./db";

// One writer at a time on the shared local.db.
test.describe.configure({ mode: "serial" });

const PATH = "/e2e-beacon";
const CHROME =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const count = () =>
  withDb(
    (db) =>
      (
        db.prepare("SELECT COUNT(*) AS n FROM analytics_event WHERE path = ?").get(PATH) as {
          n: number;
        }
      ).n,
  );

test.afterAll(() => {
  withDb((db) => db.prepare("DELETE FROM analytics_event WHERE path = ?").run(PATH));
});

test.describe("events beacon", () => {
  const post = (
    request: import("@playwright/test").APIRequestContext,
    body: unknown,
    headers: Record<string, string> = {},
  ) =>
    request.post("/api/v1/events", {
      data: typeof body === "string" ? body : JSON.stringify(body),
      headers: { "content-type": "application/json", "user-agent": CHROME, ...headers },
    });

  test("records a visit without storing an address, and always answers 204", async ({
    request,
  }) => {
    const before = count();
    const r = await post(request, { type: "pageview", path: PATH, locale: "en", referrer: null });
    expect(r.status()).toBe(204);
    expect(count()).toBe(before + 1);
    const row = withDb(
      (db) =>
        db
          .prepare("SELECT * FROM analytics_event WHERE path = ? ORDER BY at DESC LIMIT 1")
          .get(PATH) as Record<string, unknown>,
    );
    expect(Object.keys(row).join()).not.toMatch(/ip(?!_)|address/);
    expect(String(row.visitor_hash)).toMatch(/^[\w-]{16,}$/);
    expect(row).toMatchObject({ device: "desktop", browser: "Chrome" });
  });

  test("drops bots, bad input, oversized bodies and other origins quietly", async ({ request }) => {
    const before = count();
    const good = { type: "pageview", path: PATH, locale: "en", referrer: null };
    for (const r of [
      await post(request, good, { "user-agent": "Googlebot/2.1" }),
      await post(request, good, { "user-agent": "HeadlessChrome/130" }),
      await post(request, { type: "nope", path: PATH }),
      await post(request, "not json"),
      await post(request, { ...good, referrer: "x".repeat(5_000) }),
      await post(request, good, { origin: "https://evil.example" }),
    ])
      expect(r.status()).toBe(204);
    expect(count()).toBe(before);
  });

  test("a public page sends its own pageview", async ({ page }) => {
    const sent = page.waitForRequest(
      (r) => r.url().endsWith("/api/v1/events") && r.method() === "POST",
    );
    await page.goto("/");
    // Chromium doesn't expose a sendBeacon Blob body to Playwright, and the
    // server drops headless user agents as bots; the server side is covered above.
    const req = await sent;
    expect(new URL(req.url()).pathname).toBe("/api/v1/events");
    expect(req.headers()["content-type"]).toContain("application/json");
  });
});

test.describe("signed cron routes", () => {
  const auth = (s: string) => ({ authorization: `Bearer ${s}` });

  test("refuse a missing or wrong secret", async ({ request }) => {
    expect((await request.get("/api/cron/rollup")).status()).toBe(401);
    expect((await request.get("/api/cron/rollup", { headers: auth("nope") })).status()).toBe(401);
    expect((await request.get("/api/cron/sync")).status()).toBe(401);
  });

  test("run a known job with the right secret, and 404 an unknown one", async ({ request }) => {
    const ok = await request.post("/api/cron/rollup", { headers: auth("e2e-cron-secret") });
    expect(ok.status()).toBe(200);
    const body = await ok.json();
    expect(body).toMatchObject({ ok: true, job: "rollup" });
    expect(body.result.days).toHaveLength(2);
    expect(
      (await request.get("/api/cron/nothing", { headers: auth("e2e-cron-secret") })).status(),
    ).toBe(404);
  });
});
