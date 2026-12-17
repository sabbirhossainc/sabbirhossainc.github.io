import { expect, type Page, test } from "@playwright/test";
import { BROKEN_REFRESH_URL, E2E_OWNER_GITHUB_ID, PUBLIC_URL } from "../playwright.config";
import { cleanUp, makeSession, signIn } from "./admin-session";

/**
 * Spec content-cache-refresh: a save in the admin shows on the public site at
 * the next request; when the public site can't be reached the save still
 * stands, and the owner is told. Uses /talks, hidden at launch.
 */
test.describe.configure({ mode: "serial" });
test.afterAll(() => cleanUp());

const FLAG = "page.talks";

async function setTalks(page: Page, origin: string, state: "hidden" | "live" | "coming_soon") {
  await page.goto(`${origin}/admin/flags`);
  const select = page.getByLabel(`State of ${FLAG}`);
  await select.selectOption(state);
  await expect(select).toBeEnabled();
}

const talksHeading = (page: Page) => page.getByRole("heading", { level: 1 });

test.beforeEach(async ({ page }) => {
  await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
});

test("when the public site can't be reached, the save stands and the owner is warned", async ({
  page,
}) => {
  await setTalks(page, BROKEN_REFRESH_URL, "coming_soon");
  await expect(page.getByText("The public site didn't refresh yet")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(`State of ${FLAG}`)).toHaveValue("coming_soon");

  await page.goto(`${BROKEN_REFRESH_URL}/admin/audit`);
  await expect(page.getByRole("cell", { name: "cache.refresh_failed" }).first()).toBeVisible();

  await setTalks(page, BROKEN_REFRESH_URL, "hidden");
});

test("a saved flag shows on the public site at the next request", async ({ page }) => {
  await page.goto(`${PUBLIC_URL}/talks`);
  await expect(talksHeading(page)).toContainText(/not found/i);

  await setTalks(page, "", "live");
  await expect(page.getByText("The public site didn't refresh yet")).toHaveCount(0);
  await page.goto(`${PUBLIC_URL}/talks`);
  await expect(talksHeading(page)).not.toContainText(/not found/i);

  await setTalks(page, "", "hidden");
  await page.goto(`${PUBLIC_URL}/talks`);
  await expect(talksHeading(page)).toContainText(/not found/i);
});
