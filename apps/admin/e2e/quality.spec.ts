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
  const res = await page.goto("/admin");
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
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  expect(violations).toEqual([]);
});

/** Spec admin-appearance: the preset's palette and font, the pointer rule, both schemes. */
test.describe("appearance", () => {
  test("loads Space Grotesk through its variable, with the Bengali fallback", async ({ page }) => {
    await page.goto("/admin/sign-in");
    const vars = await page.evaluate(() => {
      const html = getComputedStyle(document.documentElement);
      return {
        grotesk: html.getPropertyValue("--font-space-grotesk"),
        bengali: html.getPropertyValue("--font-noto-bengali"),
        body: getComputedStyle(document.body).fontFamily,
      };
    });
    expect(vars.grotesk).toMatch(/Space Grotesk/);
    expect(vars.bengali).toMatch(/Noto Sans Bengali/);
    expect(vars.body).toMatch(/Space Grotesk/);
  });

  test("uses the preset's green primary, and a pointer on enabled buttons", async ({ page }) => {
    await page.goto("/admin/sign-in");
    // The CSS build may rewrite oklch() as lab(), so compare painted pixels.
    const [primary, preset] = await page.evaluate(() => {
      const canvas = document.createElement("canvas").getContext("2d")!;
      const paint = (color: string) => {
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
        return [...canvas.getImageData(0, 0, 1, 1).data];
      };
      const probe = document.createElement("div");
      probe.style.color = "var(--primary)";
      document.body.append(probe);
      const resolved = getComputedStyle(probe).color;
      probe.remove();
      return [paint(resolved), paint("oklch(0.527 0.154 150.069)")];
    });
    for (const [i, channel] of preset.entries())
      expect(Math.abs(primary[i]! - channel)).toBeLessThanOrEqual(1);
    const button = page.getByRole("button", { name: "Sign in with GitHub" });
    await expect(button).toHaveCSS("cursor", "pointer");
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`follows a ${scheme} system scheme and passes axe`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
      for (const path of ["/admin", "/admin/settings"]) {
        await page.goto(path);
        await page.waitForLoadState("load");
        if (scheme === "dark") await expect(page.locator("html")).toHaveClass(/\bdark\b/);
        else await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(
          violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
          path,
        ).toEqual([]);
      }
    });
  }
});

/** Spec public-theme-selection: the admin has no theme controls. */
test("Settings has no theme section, and the old preview address is gone", async ({ page }) => {
  await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }).cookie);
  await page.goto("/admin/settings");
  await expect(page.getByRole("heading", { name: "SEO defaults" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "UI theme" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Colour scheme default" })).toHaveCount(0);
  // Unknown admin paths fall to the [entity] route, whose notFound() streams,
  // so the status is 200 and the 404 page is the signal (as for import review).
  await page.goto("/admin/preview");
  await expect(page.getByText(/not found|404/i).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Open preview" })).toHaveCount(0);
});
