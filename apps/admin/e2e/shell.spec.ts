import { expect, type Page, test } from "@playwright/test";
import { E2E_OWNER_GITHUB_ID } from "../playwright.config";
import { cleanUp, makeSession, signIn } from "./admin-session";

/** Spec admin-shell: the frame around every owner page. */
test.afterAll(() => cleanUp());

const owner = (page: Page) =>
  signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);

const sidebar = (page: Page) => page.getByRole("navigation", { name: "Admin" });

test.describe("wide screens", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test.beforeEach(async ({ page }) => owner(page));

  test("only the panel scrolls, under a fixed sidebar and top bar", async ({ page }) => {
    await page.goto("/projects");
    const main = page.getByRole("main");
    const banner = page.getByRole("banner");
    await expect(banner).toBeVisible();
    const before = {
      nav: (await sidebar(page).boundingBox())!.y,
      bar: (await banner.boundingBox())!.y,
    };
    await main.evaluate((el) => el.scrollTo(0, 600));
    await page.mouse.wheel(0, 600);
    expect(await main.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect((await sidebar(page).boundingBox())!.y).toBe(before.nav);
    expect((await banner.boundingBox())!.y).toBe(before.bar);
  });

  test("the panel sits on a different surface from the canvas", async ({ page }) => {
    await page.goto("/");
    const [canvas, panel] = await page.evaluate(() => {
      const wrapper = document.querySelector('[data-slot="sidebar-wrapper"]')!;
      const panelEl = document.querySelector('[data-slot="admin-panel"]')!;
      return [getComputedStyle(wrapper).backgroundColor, getComputedStyle(panelEl).backgroundColor];
    });
    expect(panel).not.toBe(canvas);
  });

  test("Dashboard is a top-level item above the collapsible groups", async ({ page }) => {
    await page.goto("/");
    const dash = sidebar(page).getByRole("link", { name: "Dashboard" });
    await expect(dash).toHaveAttribute("aria-current", "page");
    for (const g of ["Site", "About me", "Work and writing", "Growth pages", "Security"])
      await expect(sidebar(page).getByRole("button", { name: g, exact: true })).toHaveAttribute(
        "aria-expanded",
        /true|false/,
      );
  });

  test("a collapsed group stays collapsed over a reload", async ({ page }) => {
    await page.goto("/");
    const about = sidebar(page).getByRole("button", { name: "About me", exact: true });
    await expect(about).toHaveAttribute("aria-expanded", "true");
    await about.click();
    await expect(about).toHaveAttribute("aria-expanded", "false");
    await expect(sidebar(page).getByRole("link", { name: "Skills", exact: true })).toBeHidden();
    await page.reload();
    await expect(
      sidebar(page).getByRole("button", { name: "About me", exact: true }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  test("the current page's group opens even if it was collapsed", async ({ page }) => {
    await page.goto("/");
    await sidebar(page).getByRole("button", { name: "About me", exact: true }).click();
    await page.goto("/skills");
    await expect(
      sidebar(page).getByRole("button", { name: "About me", exact: true }),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(sidebar(page).getByRole("link", { name: "Skills", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("the sidebar toggle hides and shows the sidebar, and remembers", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Hide sidebar" }).click();
    await expect(sidebar(page)).toBeHidden();
    await expect(page.getByRole("button", { name: "Show sidebar" })).toBeVisible();
    await page.reload();
    await expect(sidebar(page)).toBeHidden();
    await page.getByRole("button", { name: "Show sidebar" }).click();
    await expect(sidebar(page)).toBeVisible();
  });

  test("a skip link moves focus to the main content", async ({ page }) => {
    await page.goto("/inbox");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
  });

  test("the breadcrumb shows only Dashboard on the dashboard", async ({ page }) => {
    await page.goto("/");
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs.getByRole("listitem")).toHaveCount(1);
    await expect(crumbs.getByText("Dashboard")).toHaveAttribute("aria-current", "page");
  });

  test("a record's breadcrumb is group, linked page, then the record", async ({ page }) => {
    await page.goto("/projects");
    await page.getByRole("main").getByRole("link", { name: "Photo Booth" }).click();
    await expect(page).toHaveURL(/\/projects\/[^/]+$/);
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs.getByText("Work and writing")).toBeVisible();
    await expect(crumbs.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "href",
      "/projects",
    );
    await expect(crumbs.getByText("Photo Booth")).toHaveAttribute("aria-current", "page");
  });

  test("200% zoom does not scroll the shell sideways", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 400 });
    await page.goto("/projects");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("account menu", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test.beforeEach(async ({ page }) => owner(page));

  const trigger = (page: Page) => page.getByRole("button", { name: "Account menu" });

  test("shows the owner and works from the keyboard", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/Signed in as/)).toHaveCount(0);
    await trigger(page).focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByText("E2E", { exact: true })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Profile" })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Security" })).toBeVisible();
    // Opening with Enter may already focus the first item, so ArrowDown lands on
    // the first or the second: either way, focus is on a menu item.
    await page.keyboard.press("ArrowDown");
    await expect(menu.locator('[role="menuitem"]:focus')).toHaveCount(1);
    // Floating elevation: a hairline ring and a deep, soft shadow.
    const shadow = await menu.evaluate((el) => getComputedStyle(el).boxShadow);
    expect(shadow).toContain("16px");
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger(page)).toBeFocused();
  });

  test("signs out", async ({ page }) => {
    await page.goto("/");
    await trigger(page).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/sign-in/);
  });

  test("a chosen scheme overrides the OS and survives a reload; System goes back", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await trigger(page).click();
    await page.getByRole("menuitem", { name: "Theme" }).click();
    await page.getByRole("menuitemradio", { name: "Light" }).click();
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
    await trigger(page).click();
    await page.getByRole("menuitem", { name: "Theme" }).click();
    await page.getByRole("menuitemradio", { name: "System" }).click();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  });
});

test.describe("small screens", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the Menu bar opens a full-screen menu that closes on navigation", async ({ page }) => {
    await owner(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    const menu = page.getByRole("dialog");
    await expect(menu).toBeVisible();
    const width = (await menu.boundingBox())!.width;
    expect(width).toBeGreaterThanOrEqual(389);
    await menu.getByRole("link", { name: "Inbox" }).click();
    await expect(page).toHaveURL(/\/inbox$/);
    await expect(menu).toBeHidden();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
