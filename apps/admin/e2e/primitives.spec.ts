import { expect, type Page, test } from "@playwright/test";
import { E2E_OWNER_GITHUB_ID } from "../playwright.config";
import { cleanUp, makeSession, signIn } from "./admin-session";

/**
 * Spec admin-appearance, "Dense controls" and "Depth comes from hairlines":
 * the shared primitives take the console's sizes through the admin stylesheet.
 */
test.afterAll(() => cleanUp());

const box = (page: Page, selector: string) =>
  page
    .locator(selector)
    .filter({ visible: true })
    .first()
    .evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        height: el.getBoundingClientRect().height,
        radius: s.borderTopLeftRadius,
        shadow: s.boxShadow,
      };
    });

test.describe("fine pointer", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
  });

  test("buttons and inputs are 28px tall with a 6px radius", async ({ page }) => {
    await page.goto("/settings");
    const button = await box(page, '[data-slot="button"][data-size="default"]');
    const input = await box(page, '[data-slot="input"]');
    expect(button.height).toBe(28);
    expect(button.radius).toBe("6px");
    expect(input.height).toBe(28);
    expect(input.radius).toBe("6px");
  });

  test("inputs draw their edge with a hairline ring, not a border", async ({ page }) => {
    await page.goto("/settings");
    const input = page.locator('[data-slot="input"]').first();
    await expect(input).toHaveCSS("border-top-width", "0px");
    expect((await box(page, '[data-slot="input"]')).shadow).toContain("0.5px");
  });

  test("native selects match the 28px controls", async ({ page }) => {
    await page.goto("/flags");
    expect((await box(page, "main select")).height).toBe(28);
  });

  test("table rows are about 48px", async ({ page }) => {
    await page.goto("/audit");
    const row = await box(page, "main tbody tr");
    expect(row.height).toBeGreaterThanOrEqual(44);
    expect(row.height).toBeLessThanOrEqual(52);
  });
});

test.describe("coarse pointer", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test("controls grow to at least 40px", async ({ page }) => {
    await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
    await page.goto("/settings");
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    expect(
      (await box(page, '[data-slot="button"][data-size="default"]')).height,
    ).toBeGreaterThanOrEqual(40);
    expect((await box(page, '[data-slot="input"]')).height).toBeGreaterThanOrEqual(40);
  });
});

/** Review fixes: accent marker, machine values, switch contrast, forced colours. */
test.describe("marks and edges", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
  });

  test("the current nav item carries a green accent marker", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/skills");
    const current = page
      .getByRole("navigation", { name: "Admin" })
      .locator('[aria-current="page"]');
    const shadow = await current.evaluate((el) => getComputedStyle(el).boxShadow);
    // The CSS build may rewrite the colour (oklch → lab), so compare painted pixels.
    const [marker, green] = await page.evaluate(
      (list) => {
        const ctx = document.createElement("canvas").getContext("2d")!;
        return list.map((v) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = v;
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
        });
      },
      [shadow.slice(0, shadow.indexOf(")") + 1), "oklch(0.527 0.154 150.069)"],
    );
    for (const [i, channel] of green!.entries())
      expect(Math.abs(marker![i]! - channel)).toBeLessThanOrEqual(1);
  });

  test("keys and slugs in lists use the monospace face", async ({ page }) => {
    await page.goto("/skill-groups");
    const cell = page.getByTestId("admin-row").first().locator("code");
    await expect(cell).toHaveCount(1);
    await expect(cell).toHaveCSS("font-size", "12px");
    expect(await cell.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/mono/i);
  });

  test("an off switch stands out from the panel at 3:1", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/projects/new");
    const ratio = await page
      .locator('[data-slot="switch"][data-state="unchecked"]')
      .first()
      .evaluate((el) => {
        const rgb = (c: string) => {
          const ctx = document.createElement("canvas").getContext("2d")!;
          ctx.fillStyle = c;
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
        };
        const lum = ([r, g, b]: number[]) =>
          [r!, g!, b!]
            .map((v) => v / 255)
            .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
            .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i]!, 0);
        const track = lum(rgb(getComputedStyle(el).backgroundColor));
        const panel = lum(
          rgb(getComputedStyle(document.querySelector("#main")!.parentElement!).backgroundColor),
        );
        const [hi, lo] = track > panel ? [track, panel] : [panel, track];
        return (hi + 0.05) / (lo + 0.05);
      });
    expect(ratio).toBeGreaterThanOrEqual(3);
  });

  test("fields keep a visible edge in forced colours", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/experience/new");
    for (const sel of ['[data-slot="textarea"]', "select", '[data-slot="input"]']) {
      const width = await page
        .locator(sel)
        .filter({ visible: true })
        .first()
        .evaluate((el) => getComputedStyle(el).borderTopWidth);
      expect(width, sel).not.toBe("0px");
    }
    await page.goto("/skills");
    const current = page
      .getByRole("navigation", { name: "Admin" })
      .locator('[aria-current="page"]');
    const outline = await current.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe("none");
  });
});
