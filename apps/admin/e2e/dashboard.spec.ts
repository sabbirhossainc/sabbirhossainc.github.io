import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { BROKEN_REFRESH_URL, E2E_OWNER_GITHUB_ID } from "../playwright.config";
import { cleanUp, makeSession, signIn, withDb } from "./admin-session";

/**
 * Spec admin-dashboard. The empty "No changes yet." rail is covered by a unit
 * test (test/dashboard.test.ts): emptying the audit log here would wipe the
 * owner's local history in local.db.
 */
test.afterAll(() => cleanUp());

const owner = (page: Page) =>
  signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);

const headline = (page: Page) => page.getByRole("region", { name: "Visitors" });

test.describe("headline", () => {
  test.beforeEach(async ({ page }) => owner(page));

  test("shows 7 days by default, with a chart and its text summary", async ({ page }) => {
    await page.goto("/");
    const region = headline(page);
    await expect(region.locator('[data-slot="headline-total"]')).toHaveText(/^\d[\d,]*$/);
    const chart = region.getByRole("img");
    await expect(chart).toHaveAttribute("data-days", "7");
    await expect(region.locator('[data-slot="chart-summary"]')).toHaveText(
      /^(No visitors|\d[\d,]* visitors?) in 7 days/,
    );
    await expect(chart).toHaveAttribute(
      "aria-describedby",
      (await region.locator('[data-slot="chart-summary"]').getAttribute("id"))!,
    );
    await expect(region.getByRole("link", { name: "7 days" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(region.getByRole("link", { name: "Open Analytics" })).toHaveAttribute(
      "href",
      "/analytics?days=7",
    );
  });

  test("switches to 30 days in the URL, and a reload keeps it", async ({ page }) => {
    await page.goto("/");
    await headline(page).getByRole("link", { name: "30 days" }).click();
    await expect(page).toHaveURL(/\/\?days=30$/);
    await expect(headline(page).getByRole("img")).toHaveAttribute("data-days", "30");
    await page.reload();
    const region = headline(page);
    await expect(region.getByRole("img")).toHaveAttribute("data-days", "30");
    await expect(region.locator('[data-slot="chart-summary"]')).toHaveText(/ in 30 days/);
    await expect(region.getByRole("link", { name: "Open Analytics" })).toHaveAttribute(
      "href",
      "/analytics?days=30",
    );
  });

  test("regions load in place, with busy skeletons first", async ({ page }) => {
    const res = await page.request.get("/");
    const html = await res.text();
    expect(html.match(/aria-busy="true"/g)?.length ?? 0).toBeGreaterThanOrEqual(3);
  });
});

test.describe("cards and tiles", () => {
  test.beforeEach(async ({ page }) => owner(page));

  test("the inbox card shows unread messages and opens the inbox", async ({ page }) => {
    const unread = withDb(
      (db) =>
        (
          db.prepare("SELECT count(*) AS n FROM contact_message WHERE status = 'new'").get() as {
            n: number;
          }
        ).n,
    );
    await page.goto("/");
    const card = page.locator('[data-slot="summary-card"]').filter({ hasText: "Unread messages" });
    await expect(card.locator('[data-slot="summary-value"]')).toHaveText(String(unread));
    await expect(card.getByRole("link", { name: "Unread messages" })).toHaveAttribute(
      "href",
      "/inbox",
    );
  });

  test("the unpublished articles card links to Articles", async ({ page }) => {
    await page.goto("/");
    const card = page
      .locator('[data-slot="summary-card"]')
      .filter({ hasText: "Unpublished articles" });
    await expect(card.getByRole("link", { name: "Unpublished articles" })).toHaveAttribute(
      "href",
      "/articles",
    );
  });

  test("the hidden home sections tile shows the count and links to Sections", async ({ page }) => {
    const hidden = withDb(
      (db) =>
        (
          db
            .prepare("SELECT count(*) AS n FROM section WHERE page = '/' AND visible = 0")
            .get() as {
            n: number;
          }
        ).n,
    );
    await page.goto("/");
    const tile = page
      .locator('[data-slot="stat-tile"]')
      .filter({ hasText: "Hidden home sections" });
    await expect(tile.locator("dd")).toHaveText(String(hidden));
    await expect(tile.getByRole("link")).toHaveAttribute("href", "/sections");
  });

  test("the rail lists recent changes and links to the audit log", async ({ page }) => {
    await page.goto("/");
    const rail = page.locator('[data-slot="page-rail"]');
    await expect(rail.getByRole("heading", { name: "Recent changes" })).toBeVisible();
    await expect(rail.getByRole("link", { name: "Full audit log" })).toHaveAttribute(
      "href",
      "/audit",
    );
  });
});

test("an expiring Vercel token shows an alert above the headline", async ({ page }) => {
  const existing = withDb((db) =>
    db.prepare("SELECT count(*) AS n FROM integration_token WHERE provider = 'vercel'").get(),
  ) as { n: number };
  test.skip(existing.n > 0, "local.db already holds a Vercel token; not overwriting it");
  const id = randomUUID();
  const expires = Date.now() + 5 * 86_400_000 + 3_600_000;
  withDb((db) =>
    db
      .prepare(
        "INSERT INTO integration_token (id, provider, token_enc, last4, scope_note, expires_at, created_at, updated_at) VALUES (?, 'vercel', 'e2e', 'e2e0', '', ?, ?, ?)",
      )
      .run(id, expires, Date.now(), Date.now()),
  );
  try {
    await owner(page);
    await page.goto("/");
    const alert = page.getByRole("alert").filter({ hasText: "Vercel" });
    await expect(alert).toHaveText(/^Your Vercel token expires in 5 days\. Replace it$/);
    await expect(alert.getByRole("link", { name: "Replace it" })).toHaveAttribute(
      "href",
      "/integrations",
    );
    const alertBox = (await alert.boundingBox())!;
    const headBox = (await headline(page).boundingBox())!;
    expect(alertBox.y).toBeLessThan(headBox.y);
  } finally {
    withDb((db) => db.prepare("DELETE FROM integration_token WHERE id = ?").run(id));
  }
});

/**
 * The 3202 server runs with E2E_BREAK_ANALYTICS=1 (playwright.config.ts). A
 * 3202 server left running from before that flag existed is reused locally
 * and lacks it: stop it so Playwright starts a fresh one.
 */
test("an analytics outage leaves the cards and the rail in place", async ({ page }) => {
  await owner(page);
  await page.goto(`${BROKEN_REFRESH_URL}/`);
  const region = headline(page);
  const error = region.locator('[data-slot="error-state"]');
  await expect(error).toContainText("couldn’t be loaded");
  await expect(error.getByRole("link", { name: "Try again" })).toHaveAttribute("href", "/");
  await expect(
    page.locator('[data-slot="summary-card"]').filter({ hasText: "Unread messages" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recent changes" })).toBeVisible();
});
