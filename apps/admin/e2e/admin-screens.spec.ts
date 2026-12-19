import { expect, test } from "@playwright/test";
import { E2E_OWNER_GITHUB_ID } from "../playwright.config";
import { cleanUp, makeSession, signIn } from "./admin-session";

// One writer at a time on the shared local.db.
test.describe.configure({ mode: "serial" });
test.afterAll(() => cleanUp());

test("the admin is never tracked", async ({ page }) => {
  let hit = false;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/v1/events")) hit = true;
  });
  await page.goto("/sign-in");
  await page.waitForLoadState("networkidle");
  expect(hit).toBe(false);
});

test.describe("admin screens", () => {
  test("analytics shows the own-events source and activity", async ({ page }) => {
    await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
    await page.goto("/analytics?days=7");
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
    await page.goto("/integrations");
    for (const name of ["Vercel", "Netlify"]) {
      const section = page.getByRole("region", { name });
      await expect(section.getByText("Not connected")).toBeVisible();
      // Spec admin-appearance: status is words plus a tone, never colour alone.
      await expect(section.locator('[data-status="neutral"]')).toHaveText("Not connected");
      await expect(section.getByRole("button", { name: "Test and save" })).toBeDisabled();
    }
    await page.getByLabel("Vercel token").fill("short");
    await expect(page.getByRole("button", { name: "Test and save" }).first()).toBeDisabled();
  });

  test("the import page and an invalid review link", async ({ page }) => {
    await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
    await page.goto("/projects/import");
    await expect(page.getByRole("heading", { name: "Import or add a project" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Add manually" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sync all" })).toBeVisible();
    // The panel streams inside Suspense, so notFound() shows the 404 page with status 200.
    await page.goto("/projects/import/review?repo=not-a-repo");
    await expect(page.getByRole("heading", { name: /^Review / })).toHaveCount(0);
    await expect(page.getByText(/not found|404/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Import project" })).toHaveCount(0);
  });

  test("a project's page offers sync and deploy checks", async ({ page }) => {
    await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
    await page.goto("/projects");
    await page.getByRole("link", { name: /Dua/ }).first().click();
    const panel = page.getByRole("region", { name: "GitHub and deploy" });
    await expect(panel.getByRole("button", { name: "Sync now" })).toBeVisible();
    await expect(panel.getByRole("button", { name: "Check deploy" })).toBeVisible();
    await expect(panel.getByTestId("deploy-state")).toHaveText("not checked");
  });
});
