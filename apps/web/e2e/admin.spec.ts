import { expect, test } from "@playwright/test";
import { E2E_OWNER_GITHUB_ID } from "../playwright.config";
import { cleanUp, makeSession as session, signIn, withDb } from "./admin-session";

const makeSession = (o: Parameters<typeof session>[0]) => session(o).cookie;

// One writer at a time on the shared local.db.
test.describe.configure({ mode: "serial" });

test.afterAll(() => {
  cleanUp();
  withDb((db) => db.prepare("DELETE FROM talk WHERE event = 'E2E meetup'").run());
});

const ADMIN_PATHS = [
  "/admin",
  "/admin/inbox",
  "/admin/projects",
  "/admin/projects/import",
  "/admin/projects/import/review?repo=a/b",
  "/admin/analytics",
  "/admin/integrations",
  "/admin/experience",
  "/admin/talks/new",
  "/admin/articles",
  "/admin/media",
  "/admin/flags",
  "/admin/settings",
  "/admin/audit",
  "/admin/security",
  "/admin/verify",
  "/admin/sign-in",
];

test("signed out: the admin sends you to the GitHub-only sign-in", async ({ page }) => {
  await page.goto("/admin/projects");
  await expect(page).toHaveURL(/\/admin\/sign-in$/);
  await expect(page.getByRole("button", { name: "Sign in with GitHub" })).toBeVisible();
  await expect(page.getByLabel(/password|email/i)).toHaveCount(0);
});

test("a GitHub account that isn't the owner's gets 404 everywhere, actions included", async ({
  page,
  request,
}) => {
  const cookie = makeSession({ githubId: "999", factor: true });
  for (const p of ADMIN_PATHS) {
    const r = await request.get(p, {
      headers: { cookie: `better-auth.session_token=${cookie}` },
      maxRedirects: 0,
    });
    expect(r.status(), p).toBe(404);
  }
  const post = await request.post("/admin/talks", {
    headers: { cookie: `better-auth.session_token=${cookie}`, "next-action": "x" },
    maxRedirects: 0,
  });
  expect(post.status()).toBe(404);
  await signIn(page, cookie);
  const res = await page.goto("/admin");
  expect(res?.status()).toBe(404);
});

test("the owner without a second factor is held at the verify page", async ({ page }) => {
  await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: false }));
  await page.goto("/admin/projects");
  await expect(page).toHaveURL(/\/admin\/verify\?next=%2Fadmin%2Fprojects$/);
  await expect(page.getByRole("heading", { name: "Second factor" })).toBeVisible();
});

test("the owner can create, hide and delete an item", async ({ page }) => {
  await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }));
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.goto("/admin/talks/new");
  await page.getByRole("button", { name: "Create" }).click();
  await expect(page.getByText("Required").first()).toBeVisible();
  await page.getByLabel("Title").fill("Server actions in practice");
  await page.getByLabel("Event").fill("E2E meetup");
  await page.getByLabel("Date").fill("2027-02-01");
  await page.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("heading", { name: "Edit talk" })).toBeVisible();

  await page.goto("/admin/talks");
  const row = page.getByTestId("admin-row").filter({ hasText: "Server actions in practice" });
  await row.getByRole("button", { name: /^Hide/ }).click();
  await expect(row.getByRole("button", { name: /^Show/ })).toBeVisible();

  await row.getByRole("link", { name: "Server actions in practice" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await expect(page).toHaveURL(/\/admin\/talks$/);
  await expect(page.getByText("Server actions in practice")).toHaveCount(0);

  await page.goto("/admin/audit");
  await expect(page.getByRole("cell", { name: "talk.delete" }).first()).toBeVisible();
});

/** A one-page PDF with real text, so the server's PDF reader can extract it. */
function pdf(text: string): Buffer {
  const stream = `BT /F1 12 Tf 40 760 Td (${text}) Tj ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) out += `${String(o).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

test("the résumé upload refuses a phone number and serves a clean file", async ({
  page,
  request,
}) => {
  await signIn(page, makeSession({ githubId: E2E_OWNER_GITHUB_ID, factor: true }));
  await page.goto("/admin/profile");
  const file = page.getByLabel("File");
  await file.setInputFiles({
    name: "cv.pdf",
    mimeType: "application/pdf",
    buffer: pdf("Call +880 1712 345678"),
  });
  await page.getByRole("button", { name: "Upload résumé" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "phone number" })).toBeVisible();

  const versionNow = async () =>
    Number(
      (await page.getByText(/Current: version \d+|No file yet/).textContent())?.match(
        /version (\d+)/,
      )?.[1] ?? 0,
    );
  const before = await versionNow();
  const stamp = `E2E clean ${Date.now()}`;
  await file.setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: pdf(stamp) });
  await page.getByRole("button", { name: "Upload résumé" }).click();
  await expect(page.getByText(`Current: version ${before + 1}`, { exact: false })).toBeVisible();
  const r = await request.get("/pdf/sabbir_hossain_resume.pdf");
  expect(r.status()).toBe(200);
  expect(r.headers()["content-type"]).toBe("application/pdf");
  expect((await r.body()).toString("latin1")).toContain(stamp);
});
