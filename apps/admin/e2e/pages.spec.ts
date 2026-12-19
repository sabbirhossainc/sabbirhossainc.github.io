import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { E2E_OWNER_GITHUB_ID } from "../playwright.config";
import { cleanUp, makeSession, signIn } from "./admin-session";

/** Spec admin-shell: page header, page widths and empty states. */
test.afterAll(() => cleanUp());

const owner = (page: Page) =>
  signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);

test.describe("two-column pages", () => {
  test("the rail sits beside the main column when wide", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await owner(page);
    await page.goto("/");
    // Streamed regions arrive hidden until React reveals them.
    await expect(page.locator('[data-slot="page-rail"]')).toBeVisible();
    const title = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
    const rail = (await page.locator('[data-slot="page-rail"]').boundingBox())!;
    expect(rail.x).toBeGreaterThan(title.x + 600);
  });

  test("the rail drops below the main column under 1024px", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await owner(page);
    await page.goto("/");
    await expect(page.locator('[data-slot="page-rail"]')).toBeVisible();
    await expect(page.locator('[data-slot="page-main"]')).toBeVisible();
    const main = (await page.locator('[data-slot="page-main"]').boundingBox())!;
    const rail = (await page.locator('[data-slot="page-rail"]').boundingBox())!;
    expect(rail.y).toBeGreaterThanOrEqual(main.y + main.height);
    expect(Math.abs(rail.x - main.x)).toBeLessThan(2);
  });
});

test.describe("list pages", () => {
  test.beforeEach(async ({ page }) => owner(page));

  test("start with title, count, one sentence and the create action", async ({ page }) => {
    await page.goto("/projects");
    const header = page.locator('[data-slot="page-header"]');
    await expect(header.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
    await expect(header.locator('[data-slot="page-count"]')).toHaveText(/^\d+$/);
    await expect(header.locator('[data-slot="page-description"]')).toHaveText(/^[^.]+\.$/);
    await expect(header.getByRole("link", { name: "New project" })).toBeVisible();
  });

  test("an empty list explains itself and offers the next step", async ({ page }) => {
    await page.goto("/awards");
    const empty = page.locator('[data-slot="empty-state"]');
    await expect(empty.getByText("No awards yet")).toBeVisible();
    await expect(empty.getByText(/appear/)).toBeVisible();
    await expect(empty.getByRole("link", { name: "New award" })).toBeVisible();
  });
});

test.describe("settings rows", () => {
  const rowParts = async (page: Page) => {
    await owner(page);
    await page.goto("/security");
    const text = (await page.getByTestId("backup-left").boundingBox())!;
    const button = (await page
      .getByRole("button", { name: "Make new backup codes" })
      .boundingBox())!;
    return { text, button };
  };

  test("put the label left and the control right when wide", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const { text, button } = await rowParts(page);
    expect(button.x).toBeGreaterThan(text.x + text.width);
    expect(Math.abs(button.y + button.height / 2 - (text.y + text.height / 2))).toBeLessThan(24);
  });

  test("stack the control under the label when narrow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const { text, button } = await rowParts(page);
    expect(button.y).toBeGreaterThanOrEqual(text.y + text.height);
  });

  test("put destructive actions in a danger zone, last", async ({ page }) => {
    await owner(page);
    await page.goto("/security");
    const zone = page.getByRole("region", { name: "Danger zone" });
    await expect(zone).toBeVisible();
    await expect(page.locator('[data-slot="page"] > section').last()).toHaveAttribute(
      "aria-labelledby",
      (await zone.getAttribute("aria-labelledby"))!,
    );
  });
});

test.describe("forms", () => {
  for (const path of ["/experience/new", "/articles/new", "/projects/import"])
    test(`${path} sits in the narrow column`, async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 900 });
      await owner(page);
      await page.goto(path);
      const p = page.locator('[data-slot="page"]');
      // Streamed pages arrive hidden until React reveals the boundary.
      await expect(p).toBeVisible();
      await expect(p).toHaveAttribute("data-width", "narrow");
      expect((await p.boundingBox())!.width).toBeLessThanOrEqual(960);
    });
});

test("the Markdown preview uses the admin type scale", async ({ page }) => {
  await owner(page);
  await page.goto("/articles/new");
  await page.getByLabel("Body").fill("## A heading\n\nA paragraph with `code`.\n\n- one\n- two");
  await page.getByRole("button", { name: "Preview" }).click();
  const preview = page.locator('[data-slot="markdown-preview"]');
  const h2 = preview.getByRole("heading", { level: 2, name: "A heading" });
  // The first render starts the highlighter, which can take a few seconds.
  await expect(h2).toBeVisible({ timeout: 20_000 });
  await expect(h2).toHaveCSS("font-size", "15px");
  await expect(h2).toHaveCSS("font-weight", "530");
  await expect(preview.locator("p")).toHaveCSS("font-size", "13px");
  await expect(preview.locator("ul")).toHaveCSS("list-style-type", "disc");
  await expect(preview.locator("code")).toHaveCSS("font-size", "12px");
});

test.describe("sign-in", () => {
  for (const scheme of ["light", "dark"] as const)
    test(`is a centred card on the canvas in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto("/sign-in");
      const card = page.locator('[data-slot="auth-card"]');
      const box = (await card.boundingBox())!;
      expect(Math.abs(box.x + box.width / 2 - 640)).toBeLessThan(2);
      const bg = await page.evaluate(() => [
        getComputedStyle(document.querySelector("#main")!).backgroundColor,
        getComputedStyle(document.querySelector('[data-slot="auth-card"]')!).backgroundColor,
      ]);
      expect(bg[0]).not.toBe(bg[1]);
      const h1 = card.getByRole("heading", { level: 1 });
      await expect(h1).toHaveCSS("font-size", "15px");
      await expect(h1).toHaveCSS("font-weight", "530");
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(violations.map((v) => v.id)).toEqual([]);
    });
});
