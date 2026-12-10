import { expect, test } from "@playwright/test";

test("home renders the name and title on the server", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Md. Sabbir Hossain");
  await expect(page.getByText("Full-stack Developer")).toBeVisible();
});
