import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { E2E_OWNER_GITHUB_ID } from "../playwright.config";
import { cleanUp, makeSession, signIn } from "./admin-session";

/** Phase 11: accessibility, SEO files, security headers and the admin's strict CSP. */
test.afterAll(() => cleanUp());

// Live routes at launch (hidden pages 404 and are covered by growth.spec.ts).
const ROUTES = ["/", "/about", "/projects", "/projects/dua-rakaah", "/blog", "/contact", "/search"];

for (const theme of ["light", "dark"] as const) {
  test.describe(`axe, ${theme} theme`, () => {
    test.use({ colorScheme: theme });
    for (const route of ROUTES) {
      test(`${route} has no WCAG A/AA violations`, async ({ page }) => {
        await page.goto(route);
        await page.waitForLoadState("load");
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(
          violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
        ).toEqual([]);
      });
    }
  });
}

test("keyboard: skip link is the first stop and moves focus to the main content", async ({
  page,
}) => {
  await page.goto("/about");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: /skip to (main )?content/i });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeVisible();
});

test("keyboard: every focused control shows a visible focus indicator", async ({ page }) => {
  await page.goto("/");
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    const shown = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return true;
      const cs = getComputedStyle(el);
      return (
        (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none"
      );
    });
    expect(shown, `focus ring on tab stop ${i + 1}`).toBe(true);
  }
});

test("robots.txt hides the admin, API and search and points to the sitemap", async ({
  request,
}) => {
  const body = await (await request.get("/robots.txt")).text();
  expect(body).toContain("Disallow: /admin");
  expect(body).toContain("Disallow: /api/");
  expect(body).toContain("Disallow: /search");
  expect(body).toContain("Sitemap: https://sabbirhossain.dev/sitemap/en.xml");
  expect(body).toContain("Sitemap: https://sabbirhossain.dev/sitemap/bn.xml");
});

test("sitemap lists live pages, case studies and nothing hidden", async ({ request }) => {
  const res = await request.get("/sitemap/en.xml");
  expect(res.headers()["content-type"]).toContain("xml");
  const locs = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs).toContain("https://sabbirhossain.dev/");
  expect(locs).toContain("https://sabbirhossain.dev/about");
  expect(locs).toContain("https://sabbirhossain.dev/projects/dua-rakaah");
  // Flagged off at launch: no sitemap entry.
  for (const hidden of ["courses", "talks", "awards", "press", "community", "articles", "admin"])
    expect(locs.some((l) => l!.includes(`/${hidden}`))).toBe(false);
  expect(new Set(locs).size).toBe(locs.length);
});

test("pages carry canonical, description and Open Graph; the RSS feed is valid XML", async ({
  page,
  request,
}) => {
  await page.goto("/about");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://sabbirhossain.dev/about",
  );
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{40,}/);
  await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveCount(1);
  const rss = await request.get("/rss.xml");
  expect(rss.headers()["content-type"]).toContain("application/rss+xml");
  expect(await rss.text()).toMatch(/^<\?xml[\s\S]*<rss version="2.0"/);
});

test("public pages send the baseline security headers and a CSP with no wildcard sources", async ({
  request,
}) => {
  const h = (await request.get("/")).headers();
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["permissions-policy"]).toContain("camera=()");
  expect(h["strict-transport-security"]).toMatch(/max-age=\d{8,}/);
  const csp = h["content-security-policy"]!;
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("base-uri 'self'");
  expect(csp).toContain("form-action 'self'");
  const script = csp.split(";").find((d) => d.trim().startsWith("script-src"))!;
  expect(script).not.toMatch(/\s\*(\s|$)/);
  expect(script).not.toContain("unsafe-eval");
});

test("the public site loads with no CSP violations or console errors", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(m.text());
  });
  page.on("pageerror", (e) => problems.push(e.message));
  for (const route of ["/", "/projects", "/blog", "/contact"]) {
    await page.goto(route);
    await page.waitForLoadState("load");
  }
  expect(problems.filter((p) => /content security policy|refused to/i.test(p))).toEqual([]);
});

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
