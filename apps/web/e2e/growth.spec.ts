import { expect, test } from "@playwright/test";

/**
 * Growth pages are built but flagged off at launch (D23, D41). With the seeded
 * flags every one is hidden: a 404 page, noindex, and nowhere in the nav.
 */
const HIDDEN = [
  "/articles",
  "/talks",
  "/courses",
  "/courses/any-course",
  "/courses/any-course/any-lesson",
  "/community",
  "/awards",
  "/press",
  "/uses",
];

for (const path of HIDDEN) {
  test(`${path} is hidden at launch`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/not found/i);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
}

test("no growth page appears in the header, More menu or footer", async ({ page }) => {
  await page.goto("/");
  for (const label of ["Articles", "Talks", "Courses", "Community", "Awards", "Press"]) {
    await expect(page.getByRole("link", { name: label, exact: true })).toHaveCount(0);
  }
});

test("home renders none of the growth blocks while their sections are hidden", async ({ page }) => {
  await page.goto("/");
  for (const id of ["videos", "videos-bn", "articles", "talks"]) {
    await expect(page.locator(`main section#${id}`)).toHaveCount(0);
  }
});
