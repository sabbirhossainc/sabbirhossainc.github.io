import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { E2E_OWNER_GITHUB_ID } from "../playwright.config";
import { cleanUp, makeSession, signIn } from "./admin-session";

/** Spec admin-shell, "Command palette" (design D7). */
test.afterAll(() => cleanUp());

const palette = (page: Page) => page.getByRole("dialog", { name: "Command palette" });

/** Ctrl K, retried until the shortcut listener has hydrated. */
async function openPalette(page: Page) {
  await expect(async () => {
    if (!(await palette(page).isVisible())) await page.keyboard.press("Control+k");
    await expect(palette(page)).toBeVisible({ timeout: 1000 });
  }).toPass();
}

test.beforeEach(async ({ page }) => {
  await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
});

test("Ctrl K, a few letters and Enter open the page", async ({ page }) => {
  await page.goto("/");
  await openPalette(page);
  await page.keyboard.type("testim");
  // Typing straight after opening keeps every letter.
  await expect(palette(page).getByRole("combobox")).toHaveValue("testim");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/testimonials$/);
  await expect(palette(page)).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: "Testimonials" })).toBeVisible();
});

test("a Create entry opens the new-item form", async ({ page }) => {
  await page.goto("/");
  await openPalette(page);
  await page.keyboard.type("New article");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/articles\/new$/);
});

test("focus stays in the palette, and Escape gives it back", async ({ page }) => {
  await page.goto("/");
  const account = page.getByRole("button", { name: "Account menu" });
  await account.focus();
  await openPalette(page);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    expect(await palette(page).evaluate((d) => d.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(palette(page)).toBeHidden();
  await expect(account).toBeFocused();
});

test("Ctrl K inside a text field opens the palette and leaves the field alone", async ({
  page,
}) => {
  await page.goto("/experience/new");
  const field = page.getByRole("textbox").first();
  await field.fill("abc");
  await field.press("Control+k");
  await expect(palette(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(field).toHaveValue("abc");
});

test("the sidebar Search button opens it and shows the shortcut", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const search = page.getByRole("button", { name: /^Search/ });
  await expect(search.locator("kbd")).toHaveText(/^(Ctrl K|⌘K)$/);
  await search.click();
  await expect(palette(page)).toBeVisible();
});

test("the palette is reachable from the mobile menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: /^Search/ }).click();
  await expect(palette(page)).toBeVisible();
});

for (const scheme of ["light", "dark"] as const)
  test(`passes axe with the palette open in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    await openPalette(page);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
    ).toEqual([]);
  });
