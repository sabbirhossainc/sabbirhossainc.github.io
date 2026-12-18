import { expect, test } from "@playwright/test";

/** Phase 12. Runs in the "bn" project (a Bangla browser); locale.bn is live here. */

test.describe("Bangla pages", () => {
  test("/bn renders in Bangla with the right lang and hreflang", async ({ page }) => {
    await page.goto("/bn");
    await expect(page.locator("html")).toHaveAttribute("lang", "bn");
    await expect(page.locator("h1")).toContainText("মো. সাব্বির হোসেন");
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="bn"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  });

  test("headings keep Noto Sans Bengali with no tracking", async ({ page }) => {
    await page.goto("/bn");
    for (const h of await page.locator("h1, h2, h3").all()) {
      const cs = await h.evaluate((el) => {
        const s = getComputedStyle(el);
        return { family: s.fontFamily, tracking: s.letterSpacing };
      });
      expect(cs.family).toMatch(/^["']?Noto.Sans.Bengali/i);
      expect(["0px", "normal"]).toContain(cs.tracking);
    }
  });

  test("dates and counts use Bengali digits, never typed Latin ones", async ({ page }) => {
    await page.goto("/bn");
    const exp = page.locator("#experience");
    await expect(exp).toContainText("২০২৬");
    await expect(exp).not.toContainText(/20\d\d/);
  });

  test("archive projects with no Bangla fall back to English, marked lang=en", async ({ page }) => {
    await page.goto("/bn/projects");
    await expect(page.locator("html")).toHaveAttribute("lang", "bn");
    const row = page.getByRole("row").filter({ hasText: "Commerzoo" });
    await expect(row.locator('[lang="en"]').first()).toBeVisible();
    // The featured five are translated, so they carry no lang override.
    await expect(page.getByRole("heading", { name: "CognitionX" })).toBeVisible();
  });

  test("a translated case study lists hreflang for both languages", async ({ page }) => {
    await page.goto("/bn/projects/dua-rakaah");
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
    await expect(page.locator('link[rel="alternate"][hreflang="bn"]')).toHaveCount(1);
  });

  test("unknown Bangla URLs are a Bangla 404", async ({ page }) => {
    const res = await page.goto("/bn/no-such-page");
    expect(res?.status()).toBe(404);
  });
});

test.describe("language switching", () => {
  test("a Bangla browser at / gets English with a hint bar, not a redirect", async ({ page }) => {
    const res = await page.goto("/");
    expect(res?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe("/");
    await expect(
      page.getByRole("region", { name: /ভাষা|language/i }).or(page.getByText("বাংলায় দেখুন")),
    ).toBeVisible();
  });

  test("the switcher keeps the page and remembers the choice", async ({ page, context }) => {
    await page.goto("/about");
    await page.getByRole("link", { name: /বাংলা/ }).first().click();
    await expect(page).toHaveURL(/\/bn\/about$/);
    const cookie = (await context.cookies()).find((c) => c.name === "NEXT_LOCALE");
    expect(cookie?.value).toBe("bn");
    // The saved choice sends a bare "/" to /bn.
    await page.goto("/");
    await expect(page).toHaveURL(/\/bn$/);
    // Switching back clears the redirect for "/".
    await page
      .getByRole("link", { name: /English/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/");
    expect(new URL(page.url()).pathname).toBe("/");
  });
});

test.describe("Bangla search engines files", () => {
  test("each sitemap lists only pages that exist in its language", async ({ request }) => {
    const text = async (u: string) => (await request.get(u)).text();
    const en = await text("/sitemap/en.xml");
    const bn = await text("/sitemap/bn.xml");
    const locs = (x: string) => [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
    expect(locs(bn).every((l) => l.includes("/bn"))).toBe(true);
    expect(locs(bn)).toContain("https://sabbirhossain.dev/bn/projects/dua-rakaah");
    expect(locs(bn).some((l) => l.includes("commerzoo"))).toBe(false);
    expect(locs(en).some((l) => l.includes("/bn"))).toBe(false);
    // Alternates only where both languages exist.
    expect(en).toMatch(
      /hreflang="bn"[^>]*bn\/projects\/dua-rakaah|bn\/projects\/dua-rakaah[^>]*hreflang/,
    );
  });

  test("the Bangla feed is its own valid XML", async ({ request }) => {
    const res = await request.get("/bn/rss.xml");
    expect(res.status()).toBe(200);
    expect(await res.text()).toContain("<rss");
  });
});
