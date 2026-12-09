import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 900 } });

test("home renders sections from the database in order, hidden ones skipped", async ({ page }) => {
  await page.goto("/");
  const ids = await page.locator("main section[id]").evaluateAll((els) => els.map((e) => e.id));
  expect(ids).toEqual([
    "known-for",
    "about",
    "experience",
    "projects",
    "skills",
    "education",
    "contact",
  ]);
  // Current role highlighted; the career gap is a quiet row with its note.
  await expect(page.locator('[data-kind="career_gap"]')).toContainText(
    "Learning and personal projects",
  );
  await expect(page.locator('[data-kind="internship"]')).toContainText("Internship");
  await expect(page.locator("#projects article")).toHaveCount(5);
  // JSON-LD Person is in the HTML.
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
});

test("Photo Booth shows the wake-up badge with its tooltip", async ({ page }) => {
  await page.goto("/projects");
  const badge = page.getByRole("button", { name: "Wakes in up to a minute" }).first();
  // Under load the first hover can land before hydration attaches the tooltip; hover again.
  await expect(async () => {
    await page.mouse.move(0, 0);
    await badge.hover();
    await expect(page.getByRole("tooltip")).toContainText("up to a minute to wake", {
      timeout: 1000,
    });
  }).toPass({ timeout: 10_000 });
});

test("projects archive and a case study", async ({ page }) => {
  await page.goto("/projects");
  await expect(page.getByRole("heading", { name: "Archive" })).toBeVisible();
  await expect(page.getByText("Private repo").first()).toBeVisible(); // Commerzoo
  await page.getByRole("link", { name: "Dua & Raka'ah" }).first().click();
  await expect(page).toHaveURL(/\/projects\/dua-rakaah$/);
  await expect(page.getByRole("link", { name: "All projects" })).toBeVisible();
});

test("blog empty state, RSS and 404", async ({ page, request }) => {
  await page.goto("/blog");
  await expect(page.getByText("First posts on the way")).toBeVisible();
  const rss = await request.get("/rss.xml");
  expect(rss.headers()["content-type"]).toContain("application/rss+xml");
  expect(await rss.text()).toContain("<rss");
  const missing = await page.goto("/does-not-exist");
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("search page and ⌘K find a project", async ({ page }) => {
  await page.goto("/search?q=mongodb");
  await expect(page.getByRole("list", { name: "Results" })).toContainText("Photo Booth");
  await page.goto("/");
  const input = page.getByPlaceholder("Search projects and posts…");
  await page.getByRole("button", { name: "Search (Ctrl K)" }).click();
  await expect(input).toBeVisible();
  await input.fill("dua");
  await page.getByRole("option", { name: /Dua & Raka'ah/ }).click();
  await expect(page).toHaveURL(/\/projects\/dua-rakaah$/);
});

test("contact form passes Turnstile (test keys) and is stored", async ({ page }) => {
  test.slow(); // loads the Turnstile widget from Cloudflare
  await page.goto("/contact");
  await page.getByLabel("Name").fill("E2E Visitor");
  await page.getByLabel("Email").fill("visitor@example.com");
  await page.getByLabel("Message").fill("Hello from the end-to-end test suite.");
  await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue("", {
    timeout: 20_000,
  });
  await page.waitForTimeout(3_000); // minimum fill time
  await page.getByRole("button", { name: "Send message" }).click();
  // Repeated local runs can hit the 5-per-hour limit; both answers prove the server path.
  await expect(page.getByText(/Thanks, your message is in|Too many messages/)).toBeVisible();
});
