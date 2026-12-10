import { expect, test } from "@playwright/test";
import { E2E_OWNER_GITHUB_ID } from "../playwright.config";
import { cleanUp, makeSession, signIn, withDb } from "./admin-session";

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
  cleanUp();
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

  test("the admin is never tracked", async ({ page }) => {
    let hit = false;
    page.on("request", (r) => {
      if (r.url().endsWith("/api/v1/events")) hit = true;
    });
    await page.goto("/admin/sign-in");
    await page.waitForLoadState("networkidle");
    expect(hit).toBe(false);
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

test.describe("admin screens", () => {
  test("analytics shows the own-events source and activity", async ({ page }) => {
    await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
    await page.goto("/admin/analytics?days=7");
    await expect(page.getByRole("heading", { name: "Analytics", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Own events" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    // Umami has no credentials in e2e, so its switch is not offered.
    await expect(page.getByRole("link", { name: "Umami" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "7 days" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(page.getByText("Résumé downloads")).toBeVisible();
    await expect(page.getByRole("region", { name: "Top pages" })).toBeVisible();
  });

  test("integrations lists both providers, none connected, with the setup steps", async ({
    page,
  }) => {
    await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
    await page.goto("/admin/integrations");
    for (const name of ["Vercel", "Netlify"]) {
      const section = page.getByRole("region", { name });
      await expect(section.getByText("Not connected")).toBeVisible();
      await expect(section.getByRole("button", { name: "Test and save" })).toBeDisabled();
    }
    await page.getByLabel("Vercel token").fill("short");
    await expect(page.getByRole("button", { name: "Test and save" }).first()).toBeDisabled();
  });

  test("the import page and an invalid review link", async ({ page }) => {
    await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
    await page.goto("/admin/projects/import");
    await expect(page.getByRole("heading", { name: "Import or add a project" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Add manually" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sync all" })).toBeVisible();
    // The panel streams inside Suspense, so notFound() shows the 404 page with status 200.
    await page.goto("/admin/projects/import/review?repo=not-a-repo");
    await expect(page.getByRole("heading", { name: /^Review / })).toHaveCount(0);
    await expect(page.getByText(/not found|404/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Import project" })).toHaveCount(0);
  });

  test("a project's page offers sync and deploy checks", async ({ page }) => {
    await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
    await page.goto("/admin/projects");
    await page.getByRole("link", { name: /Dua/ }).first().click();
    const panel = page.getByRole("region", { name: "GitHub and deploy" });
    await expect(panel.getByRole("button", { name: "Sync now" })).toBeVisible();
    await expect(panel.getByRole("button", { name: "Check deploy" })).toBeVisible();
    await expect(panel.getByTestId("deploy-state")).toHaveText("not checked");
  });
});
