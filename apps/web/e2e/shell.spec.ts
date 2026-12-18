import { expect, test } from "@playwright/test";

test.describe("desktop shell", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("header lists live pages only and the skip link targets main", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" }).first();
    for (const label of ["About", "Blog", "Projects", "Contact"]) {
      await expect(nav.getByRole("link", { name: label })).toBeVisible();
    }
    // Growth pages are hidden by their flags at launch.
    await expect(page.getByRole("link", { name: "Courses" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "More" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Skip to content" })).toHaveAttribute(
      "href",
      "#main",
    );
    await expect(page.getByRole("contentinfo")).toContainText(String(new Date().getFullYear()));
  });

  test("dark is the default; the toggle switches and remembers the colour scheme", async ({
    page,
  }) => {
    // A light OS preference doesn't matter: a first visit starts dark.
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).toHaveClass(/dark/);
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(html).not.toHaveClass(/dark/);
    await page.reload();
    await expect(html).not.toHaveClass(/dark/);
  });

  test("the header logo is the SH monogram in the brand gradient", async ({ page }) => {
    await page.goto("/");
    const home = page.getByRole("banner").getByRole("link", { name: /^SH, .+, home$/ });
    await expect(home).toBeVisible();
    await expect(home).toHaveAttribute("href", "/");
    const logo = home.locator("svg");
    await expect(logo).toHaveAttribute("aria-hidden", "true");

    const paint = () =>
      logo.evaluate((svg) => ({
        stops: [...svg.querySelectorAll("stop")].map((s) => getComputedStyle(s).stopColor),
        letters: getComputedStyle(svg.querySelector("text")!).fill,
      }));
    // Dark (the default): brand red → orange strokes, off-white letters.
    expect(await paint()).toEqual({
      stops: ["rgb(255, 51, 51)", "rgb(255, 146, 72)"],
      letters: "rgb(245, 245, 245)",
    });
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect.poll(async () => (await paint()).letters).toBe("rgb(10, 10, 10)");

    // The accent lines sit outside the outer ring only.
    const outside = await logo.evaluate((svg) => {
      const ring = svg.querySelector<SVGCircleElement>("[data-part=rings] circle")!;
      const [cx, cy, r] = [ring.cx, ring.cy, ring.r].map((a) => a.baseVal.value);
      const lines = [...svg.querySelectorAll<SVGLineElement>("[data-part=accents] line")];
      return {
        count: lines.length,
        inside: lines.flatMap((l) =>
          [
            [l.x1, l.y1],
            [l.x2, l.y2],
          ].filter(([x, y]) => Math.hypot(x.baseVal.value - cx, y.baseVal.value - cy) < r - 0.01),
        ).length,
      };
    });
    expect(outside).toEqual({ count: 4, inside: 0 });
  });
});

test.describe("phone shell", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("links move to the bottom Dock", async ({ page }) => {
    await page.goto("/");
    const dock = page.getByRole("navigation", { name: "Main" }).last();
    await expect(dock.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(dock.getByRole("link", { name: "Projects" })).toBeVisible();
    await expect(page.getByRole("banner").getByRole("link", { name: "About" })).toBeHidden();
  });
});
