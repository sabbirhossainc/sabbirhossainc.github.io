import { expect, test } from "@playwright/test";

/** adopt-brand-theme-and-typography: colour tokens and font roles, read from computed style. */

test("a first visit renders the dark brand palette", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const body = await page.locator("body").evaluate((el) => {
    const cs = getComputedStyle(el);
    return { bg: cs.backgroundColor, fg: cs.color };
  });
  expect(body.bg).toBe("rgb(7, 7, 7)");
  expect(body.fg).toBe("rgb(245, 245, 245)");
});

test("headings use Space Grotesk then Inter, tracked -0.02em", async ({ page }) => {
  await page.goto("/");
  const h1 = await page
    .locator("h1")
    .first()
    .evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        family: cs.fontFamily,
        tracking: parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize),
      };
    });
  expect(h1.family).toMatch(/Space.Grotesk/i);
  expect(h1.family).toMatch(/Inter/);
  expect(h1.family.search(/Space.Grotesk/i)).toBeLessThan(h1.family.indexOf("Inter"));
  expect(h1.tracking).toBeCloseTo(-0.02, 3);
});

test("body text, links and buttons use Space Grotesk, not monospace", async ({ page }) => {
  await page.goto("/");
  // The first paragraph, link and button that set no font role of its own.
  for (const selector of [
    "main p:not(.font-heading):not(.font-mono)",
    "main a:not(.font-heading):not(.font-mono)",
    "main [data-slot='button']",
  ]) {
    const family = await page
      .locator(selector)
      .first()
      .evaluate((el) => getComputedStyle(el).fontFamily);
    expect(family, selector).toMatch(/^["']?Space.Grotesk/i);
    expect(family, selector).not.toMatch(/mono/i);
  }
});

test("code and .font-mono use JetBrains Mono with tabular figures", async ({ page }) => {
  await page.goto("/");
  const styles = await page.evaluate(() => {
    const main = document.querySelector("main")!;
    return ["code", "span"].map((tag) => {
      const el = document.createElement(tag);
      if (tag === "span") el.className = "font-mono";
      el.textContent = "0123";
      main.append(el);
      const cs = getComputedStyle(el);
      const out = { family: cs.fontFamily, numeric: cs.fontVariantNumeric };
      el.remove();
      return out;
    });
  });
  for (const s of styles) {
    expect(s.family).toMatch(/^["']?JetBrains.Mono/i);
    expect(s.family).toMatch(/ui-monospace, monospace$/);
    expect(s.numeric).toContain("tabular-nums");
  }
});

test("fonts are self-hosted and Inter is never downloaded", async ({ page }) => {
  const requests: { url: string; type: string }[] = [];
  page.on("request", (r) => requests.push({ url: r.url(), type: r.resourceType() }));
  await page.goto("/");
  await page.waitForLoadState("load");
  await page.evaluate(() => document.fonts.ready);
  expect(requests.filter((r) => /fonts\.(googleapis|gstatic)\.com/.test(r.url))).toEqual([]);
  const fonts = requests.filter((r) => r.type === "font").map((r) => r.url);
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.filter((u) => /inter/i.test(new URL(u).pathname.split("/").pop()!))).toEqual([]);
});

test("the backdrop draws a masked grid under the brand washes, in both schemes", async ({
  page,
}) => {
  for (const scheme of ["dark", "light"] as const) {
    await page.goto("/");
    await page.evaluate(
      (s) => document.documentElement.classList.toggle("dark", s === "dark"),
      scheme,
    );
    const layers = await page.locator(".site-backdrop").evaluate((el) => {
      const grid = getComputedStyle(el, "::before");
      const wash = getComputedStyle(el, "::after");
      return { grid: grid.backgroundImage, mask: grid.maskImage, wash: wash.backgroundImage };
    });
    expect(layers.grid.match(/linear-gradient/g)).toHaveLength(2);
    expect(layers.mask).toMatch(/radial-gradient/);
    expect(layers.wash).toMatch(/radial-gradient/);
  }
});
