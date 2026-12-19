import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { E2E_OWNER_GITHUB_ID } from "../playwright.config";
import { cleanUp, makeSession, signIn } from "./admin-session";

test.afterAll(() => cleanUp());

test("the admin allows no third-party script hosts or frames and still hydrates", async ({
  page,
}) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/content security policy|refused to/i.test(m.text())) violations.push(m.text());
  });
  const s = makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true });
  await signIn(page, s.cookie);
  const res = await page.goto("/");
  const csp = res!.headers()["content-security-policy"]!;
  const script = csp.split(";").find((d) => d.trim().startsWith("script-src"))!;
  expect(script).not.toMatch(/https?:/);
  expect(csp).toContain("frame-src 'none'");
  expect(csp).toContain("connect-src 'self'");
  expect(csp).not.toContain("challenges.cloudflare.com");
  expect(res!.headers()["cache-control"]).toContain("no-store");
  expect(res!.headers()["x-content-type-options"]).toBe("nosniff");
  expect(res!.headers()["strict-transport-security"]).toBeTruthy();
  await page.waitForLoadState("load");
  // Hydrated: the account menu (a client component) opens.
  await page.getByRole("button", { name: "Account menu" }).click();
  await expect(page.getByRole("menuitem", { name: "Sign out" })).toBeVisible();
  expect(violations).toEqual([]);
});

/** Spec admin-appearance: layered greys, the admin green accent, Inter at a dense scale. */
test.describe("appearance", () => {
  /** Paints a CSS colour (any syntax) and returns its RGBA bytes, so formats don't matter. */
  const resolve = (page: import("@playwright/test").Page, values: string[]) =>
    page.evaluate((list) => {
      const ctx = document.createElement("canvas").getContext("2d")!;
      return list.map((v) => {
        const probe = document.createElement("div");
        probe.style.color = v;
        document.body.append(probe);
        const resolved = getComputedStyle(probe).color;
        probe.remove();
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = resolved;
        ctx.fillRect(0, 0, 1, 1);
        return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
      });
    }, values);

  const surfaces = {
    dark: { canvas: [8, 8, 8], panel: [22, 22, 22], card: [36, 36, 36], text: [250, 250, 250] },
    light: {
      canvas: [250, 250, 250],
      panel: [255, 255, 255],
      card: [250, 250, 250],
      text: [22, 22, 22],
    },
  } as const;

  for (const scheme of ["light", "dark"] as const) {
    test(`uses the layered greys in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/sign-in");
      const [canvas, panel, card, text] = await resolve(page, [
        "var(--bg-deep)",
        "var(--background)",
        "var(--card)",
        "var(--foreground)",
      ]);
      const want = surfaces[scheme];
      expect({ canvas, panel, card, text }).toEqual({
        canvas: [...want.canvas],
        panel: [...want.panel],
        card: [...want.card],
        text: [...want.text],
      });
    });
  }

  test("paints the primary button the admin green with its light text, and a pointer", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/sign-in");
    const button = page.getByRole("button", { name: "Sign in with GitHub" });
    const [bg, fg] = await button.evaluate((el) => {
      const s = getComputedStyle(el);
      return [s.backgroundColor, s.color];
    });
    // The admin's own preset green (shadcn b7DMt9OZ0), never the public brand red.
    const [painted, text, green, onGreen] = await resolve(page, [
      bg!,
      fg!,
      "oklch(0.527 0.154 150.069)",
      "oklch(0.982 0.018 155.826)",
    ]);
    expect(painted).toEqual(green);
    expect(text).toEqual(onGreen);
    await expect(button).toHaveCSS("cursor", "pointer");
  });

  test("sets Inter at 13px / 440, with the Bengali fallback", async ({ page }) => {
    await page.goto("/sign-in");
    const got = await page.evaluate(() => {
      const html = getComputedStyle(document.documentElement);
      const body = getComputedStyle(document.body);
      return {
        inter: html.getPropertyValue("--font-inter"),
        bengali: html.getPropertyValue("--font-noto-bengali"),
        family: body.fontFamily,
        size: body.fontSize,
        weight: body.fontWeight,
      };
    });
    expect(got.inter).toMatch(/Inter/);
    expect(got.bengali).toMatch(/Noto Sans Bengali/);
    expect(got.family).toMatch(/Inter/);
    expect(got.size).toBe("13px");
    expect(got.weight).toBe("440");
  });

  test("sets owner page titles at 15px / 530", async ({ page }) => {
    await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
    await page.goto("/settings");
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveCSS("font-size", "15px");
    await expect(h1).toHaveCSS("font-weight", "530");
  });

  test("drops transitions when the OS asks for reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/sign-in");
    const button = page.getByRole("button", { name: "Sign in with GitHub" });
    await expect(button).toHaveCSS("transition-duration", "0s");
  });

  test("keeps transitions short otherwise", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/sign-in");
    const button = page.getByRole("button", { name: "Sign in with GitHub" });
    await expect(button).toHaveCSS("transition-duration", "0.15s");
  });

  test("shows a 2px green focus ring on a tabbed control", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/sign-in");
    const button = page.getByRole("button", { name: "Sign in with GitHub" });
    await button.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    await expect(button).toHaveCSS("outline-style", "solid");
    await expect(button).toHaveCSS("outline-width", "2px");
    const color = await button.evaluate((el) => getComputedStyle(el).outlineColor);
    const [ring, green] = await resolve(page, [color, "oklch(0.527 0.154 150.069)"]);
    // The CSS build may convert colour spaces, so allow one step of rounding.
    for (const [i, channel] of green!.entries())
      expect(Math.abs(ring![i]! - channel)).toBeLessThanOrEqual(1);
  });

  for (const scheme of ["light", "dark"] as const)
    for (const width of [1280, 390])
      test(`follows a ${scheme} system scheme and passes axe at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: scheme });
        await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
        for (const path of ["/", "/projects", "/experience/new", "/settings"]) {
          await page.goto(path);
          await page.waitForLoadState("load");
          if (scheme === "dark") await expect(page.locator("html")).toHaveClass(/\bdark\b/);
          else await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
          const { violations } = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
            .analyze();
          expect(
            violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
            `${path} ${scheme} ${width}`,
          ).toEqual([]);
        }
      });
});

/** Spec public-theme-selection: the admin has no theme controls. */
test("Settings has no theme section, and the old preview address is gone", async ({ page }) => {
  await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "SEO defaults" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "UI theme" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Colour scheme default" })).toHaveCount(0);
  // Unknown admin paths fall to the [entity] route, whose notFound() streams,
  // so the status is 200 and the 404 page is the signal (as for import review).
  await page.goto("/preview");
  await expect(page.getByText(/not found|404/i).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Open preview" })).toHaveCount(0);
});
