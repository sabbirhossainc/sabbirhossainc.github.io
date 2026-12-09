import { createHmac, randomUUID } from "node:crypto";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { E2E_AUTH_SECRET, E2E_OWNER_GITHUB_ID } from "../playwright.config";

/**
 * Sessions are written straight into local.db and signed the way Better Auth
 * signs its cookie, so the guard is tested without a real GitHub round trip.
 */
// Loaded at runtime: Playwright's TypeScript loader can't resolve node:sqlite imports.
const { DatabaseSync } = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
const DB_FILE = path.resolve(__dirname, "../../../packages/db/local.db");
/** A short-lived connection, so the app server is never kept waiting on a lock. */
function withDb<T>(fn: (db: InstanceType<typeof DatabaseSync>) => T): T {
  const db = new DatabaseSync(DB_FILE);
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    return fn(db);
  } finally {
    db.close();
  }
}
const made: string[] = [];

// One writer at a time on the shared local.db.
test.describe.configure({ mode: "serial" });

function makeSession(opts: { githubId: string; factor: boolean }) {
  return withDb((db) => insertSession(db, opts));
}

function insertSession(
  db: InstanceType<typeof DatabaseSync>,
  opts: { githubId: string; factor: boolean },
) {
  const id = randomUUID();
  const now = Date.now();
  const token = `tok-${id}`;
  db.prepare(
    "INSERT INTO user (id, name, email, email_verified, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?)",
  ).run(`usr-${id}`, "E2E", `${id}@e2e.test`, now, now);
  db.prepare(
    "INSERT INTO account (id, account_id, provider_id, user_id, created_at, updated_at) VALUES (?, ?, 'github', ?, ?, ?)",
  ).run(`acc-${id}`, opts.githubId, `usr-${id}`, now, now);
  db.prepare(
    "INSERT INTO session (id, expires_at, token, created_at, updated_at, user_id) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(`ses-${id}`, now + 3_600_000, token, now, now, `usr-${id}`);
  if (opts.factor)
    db.prepare(
      "INSERT INTO session_mfa (session_id, method, verified_at) VALUES (?, 'totp', ?)",
    ).run(`ses-${id}`, now);
  made.push(`usr-${id}`);
  const sig = createHmac("sha256", E2E_AUTH_SECRET).update(token).digest("base64");
  return encodeURIComponent(`${token}.${sig}`);
}

async function signIn(page: Page, value: string) {
  await page.context().addCookies([
    {
      name: "better-auth.session_token",
      value,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

test.afterAll(() =>
  withDb((db) => {
    for (const u of made) db.prepare("DELETE FROM user WHERE id = ?").run(u);
    db.prepare("DELETE FROM talk WHERE event = 'E2E meetup'").run();
  }),
);

const ADMIN_PATHS = [
  "/admin",
  "/admin/inbox",
  "/admin/projects",
  "/admin/projects/import",
  "/admin/experience",
  "/admin/talks/new",
  "/admin/articles",
  "/admin/media",
  "/admin/flags",
  "/admin/settings",
  "/admin/audit",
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
  await expect(page).toHaveURL(/\/admin\/verify$/);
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
