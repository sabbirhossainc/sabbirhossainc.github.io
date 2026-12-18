import { createHmac } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { E2E_OWNER_GITHUB_ID } from "../playwright.config";
import { cleanUp, makeSession, signIn, withDb } from "./admin-session";

/**
 * Phase 8: the second factor. Enrolment, codes, passkeys and the 10-minute
 * re-check run through the real pages; only the GitHub step is simulated.
 */
test.describe.configure({ mode: "serial" });
test.afterAll(() => {
  cleanUp();
  withDb((db) => db.prepare("DELETE FROM talk WHERE event = 'E2E security'").run());
});

const owner = { githubId: E2E_OWNER_GITHUB_ID };

/** An RFC 6238 code computed here, independently of the app. */
function totp(secret: string, at = Date.now()) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const ch of secret.replace(/\s+/g, "").toUpperCase())
    bits += alphabet.indexOf(ch).toString(2).padStart(5, "0");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(Math.floor(at / 30_000)));
  const h = createHmac("sha1", key).update(msg).digest();
  const o = h[h.length - 1]! & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** First sign-in through the verify page; returns the owner's secret and backup codes. */
async function enrol(page: Page, from = "/admin") {
  const s = makeSession({ ...owner, factor: false });
  await signIn(page, s.cookie);
  await page.goto(from);
  await expect(page).toHaveURL(/\/admin\/verify/);
  await page.getByRole("button", { name: "Set up an authenticator app" }).click();
  await expect(page.getByRole("img", { name: /QR code/ })).toBeVisible();
  const secret = (await page.getByTestId("totp-secret").textContent())!.replace(/\s+/g, "");
  await page.getByLabel("Authenticator code").fill(totp(secret));
  await page.getByRole("button", { name: "Confirm" }).click();
  const list = page.getByTestId("backup-codes").getByRole("listitem");
  await expect(list).toHaveCount(10);
  const codes = await list.allTextContents();
  await page.getByRole("button", { name: "I’ve saved these codes" }).click();
  return { ...s, secret, codes };
}

/** Another sign-in for the same user, as a second browser would have. */
async function newSession(page: Page, userId: string, factor: boolean | number = false) {
  const s = makeSession({ ...owner, userId, factor });
  await page.context().clearCookies();
  await signIn(page, s.cookie);
  return s;
}

test("first sign-in enrols TOTP, shows ten backup codes once, then returns to the page", async ({
  page,
}) => {
  const me = await enrol(page, "/admin/projects");
  await expect(page).toHaveURL(/\/admin\/projects$/);
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();

  // The next sign-in asks for a code; no second enrolment is offered.
  await newSession(page, me.userId);
  await page.goto("/admin");
  await expect(page.getByLabel("Authenticator code")).toBeVisible();
  await expect(page.getByRole("button", { name: "Set up an authenticator app" })).toHaveCount(0);
  await page.getByLabel("Authenticator code").fill(totp(me.secret));
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});

test("a backup code works once", async ({ page }) => {
  const me = await enrol(page);
  await newSession(page, me.userId);
  await page.goto("/admin/inbox");
  await page.getByRole("button", { name: "Use a backup code" }).click();
  await page.getByLabel("Backup code").fill(me.codes[0]!);
  await page.getByRole("button", { name: "Verify backup code" }).click();
  await expect(page).toHaveURL(/\/admin\/inbox$/);

  await newSession(page, me.userId);
  await page.goto("/admin");
  await page.getByRole("button", { name: "Use a backup code" }).click();
  await expect(page.getByText("9 left")).toBeVisible();
  await page.getByLabel("Backup code").fill(me.codes[0]!);
  await page.getByRole("button", { name: "Verify backup code" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "That code didn't work" })).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/verify/);
});

test("five wrong codes lock the second factor, even for a right code", async ({ page }) => {
  const me = await enrol(page);
  await newSession(page, me.userId);
  await page.goto("/admin");
  const field = page.getByLabel("Authenticator code");
  for (let i = 0; i < 5; i++) {
    await field.fill("000000");
    await page.getByRole("button", { name: "Verify", exact: true }).click();
    // The field empties when the answer arrives; wait for it before the next try.
    await expect(field).toHaveValue("");
    await expect(
      page.getByRole("alert").filter({ hasText: "That code didn't work" }),
    ).toBeVisible();
  }
  await field.fill(totp(me.secret));
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: /Too many attempts/ })).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/verify/);
  withDb((db) => {
    const row = db
      .prepare("SELECT count(*) AS n FROM audit_log WHERE action = 'mfa.lockout' AND actor_id = ?")
      .get(me.userId) as { n: number };
    expect(row.n).toBeGreaterThan(0);
  });
});

test("without a factor, or with one older than 12 hours, no admin page or action works", async ({
  page,
  request,
}) => {
  for (const factor of [false, 13 * 3_600_000] as const) {
    const s = makeSession({ ...owner, factor });
    const cookie = `better-auth.session_token=${s.cookie}`;
    for (const p of ["/admin", "/admin/projects", "/admin/security", "/admin/talks/new"]) {
      const r = await request.get(p, { headers: { cookie }, maxRedirects: 0 });
      expect(r.status(), `${p} (${factor})`).toBe(307);
      expect(r.headers().location, p).toMatch(/\/admin\/verify/);
    }
    const post = await request.post("/admin/talks", {
      headers: { cookie, "next-action": "x" },
      maxRedirects: 0,
    });
    expect(post.status()).toBe(307);
    expect(post.headers().location).toMatch(/\/admin\/verify/);
  }
  const stale = makeSession({ ...owner, factor: 13 * 3_600_000 });
  await signIn(page, stale.cookie);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Second factor" })).toBeVisible();
});

test("a delete asks for a factor from the last 10 minutes, then carries on", async ({ page }) => {
  const me = await enrol(page);
  await newSession(page, me.userId, 11 * 60_000);
  await page.goto("/admin/talks/new");
  await page.getByLabel("Title").fill("Re-check before delete");
  await page.getByLabel("Event").fill("E2E security");
  await page.getByLabel("Date").fill("2027-03-01");
  await page.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("heading", { name: "Edit talk" })).toBeVisible();
  const editUrl = new URL(page.url()).pathname;

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await expect(page).toHaveURL(/\/admin\/verify\?fresh=1&next=/);
  await expect(page.getByText(/last 10 minutes/)).toBeVisible();
  await page.getByLabel("Authenticator code").fill(totp(me.secret));
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(page).toHaveURL((u) => u.pathname === editUrl);

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await expect(page).toHaveURL(/\/admin\/talks$/);
  await expect(page.getByText("Re-check before delete")).toHaveCount(0);
});

test("a passkey can be added on the Security page and used to sign in", async ({ page }) => {
  const me = await enrol(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
    },
  });

  await page.goto("/admin/security");
  await page.getByLabel("Name").fill("E2E key");
  await page.getByRole("button", { name: "Add a passkey" }).click();
  await expect(page.getByTestId("passkeys")).toContainText("E2E key");

  await newSession(page, me.userId);
  await page.goto("/admin/media");
  await page.getByRole("button", { name: "Use a passkey" }).click();
  await expect(page).toHaveURL(/\/admin\/media$/);

  // Removing it is a sensitive change, and this session's factor is fresh.
  await page.goto("/admin/security");
  await page.getByTestId("passkeys").getByRole("button", { name: "Remove" }).click();
  await page.getByRole("button", { name: "Yes, remove" }).click();
  await expect(page.getByText("No passkeys yet.")).toBeVisible();
});

test("the Security page lists sessions, makes new codes and signs out the others", async ({
  page,
  request,
}) => {
  const me = await enrol(page);
  const other = makeSession({ ...owner, userId: me.userId, factor: true });
  await page.goto("/admin/security");
  await expect(page.getByTestId("sessions").getByRole("listitem")).toHaveCount(2);
  await expect(page.getByText("this session")).toBeVisible();
  await expect(page.getByTestId("backup-left")).toHaveText(/10 of 10 left/);

  await page.getByRole("button", { name: "Make new backup codes" }).click();
  await page.getByRole("button", { name: "Yes, replace the old codes" }).click();
  const items = page.getByTestId("backup-codes").getByRole("listitem");
  await expect(items).toHaveCount(10);
  const fresh = await items.allTextContents();
  expect(fresh).not.toContain(me.codes[0]);

  await page.getByRole("button", { name: "Sign out everywhere else" }).click();
  await page.getByRole("button", { name: "Yes, sign out the others" }).click();
  await expect(page.getByTestId("sessions").getByRole("listitem")).toHaveCount(1);
  const r = await request.get("/admin", {
    headers: { cookie: `better-auth.session_token=${other.cookie}` },
    maxRedirects: 0,
  });
  expect(r.headers().location).toMatch(/\/admin\/sign-in$/);
});
