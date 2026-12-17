import { createHmac, randomUUID } from "node:crypto";
import path from "node:path";
import type { Page } from "@playwright/test";
import { E2E_AUTH_SECRET } from "../playwright.config";

/**
 * Sessions are written straight into local.db and signed the way Better Auth
 * signs its cookie, so the guard is tested without a real GitHub round trip.
 */
// Loaded at runtime: Playwright's TypeScript loader can't resolve node:sqlite imports.
const { DatabaseSync } = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
const DB_FILE = path.resolve(__dirname, "../../../packages/db/local.db");
type Db = InstanceType<typeof DatabaseSync>;

/** A short-lived connection, so the app server is never kept waiting on a lock. */
export function withDb<T>(fn: (db: Db) => T): T {
  const db = new DatabaseSync(DB_FILE);
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    return fn(db);
  } finally {
    db.close();
  }
}

const made: string[] = [];

export interface SessionOpts {
  githubId: string;
  /** false: no second factor; a number: the factor's age in ms; true: just now. */
  factor: boolean | number;
  /** Reuse an existing user (and its factors) instead of making a new one. */
  userId?: string;
}

/** Returns the cookie value and the ids, for a session as described. */
export function makeSession(opts: SessionOpts) {
  return withDb((db) => {
    const id = randomUUID();
    const now = Date.now();
    const token = `tok-${id}`;
    const userId = opts.userId ?? `usr-${id}`;
    if (!opts.userId) {
      db.prepare(
        "INSERT INTO user (id, name, email, email_verified, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?)",
      ).run(userId, "E2E", `${id}@e2e.test`, now, now);
      db.prepare(
        "INSERT INTO account (id, account_id, provider_id, user_id, created_at, updated_at) VALUES (?, ?, 'github', ?, ?, ?)",
      ).run(`acc-${id}`, opts.githubId, userId, now, now);
      made.push(userId);
    }
    const sessionId = `ses-${id}`;
    db.prepare(
      "INSERT INTO session (id, expires_at, token, created_at, updated_at, user_id, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)",
    ).run(sessionId, now + 3_600_000, token, now, now, userId, "Playwright e2e");
    if (opts.factor !== false) {
      const age = opts.factor === true ? 0 : opts.factor;
      db.prepare(
        "INSERT INTO session_mfa (session_id, method, verified_at) VALUES (?, 'totp', ?)",
      ).run(sessionId, now - age);
    }
    const sig = createHmac("sha256", E2E_AUTH_SECRET).update(token).digest("base64");
    return { cookie: encodeURIComponent(`${token}.${sig}`), userId, sessionId };
  });
}

export async function signIn(page: Page, cookie: string) {
  await page.context().addCookies([
    {
      name: "better-auth.session_token",
      value: cookie,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

/** Removes every user these tests made (sessions and factors cascade), and their lockouts. */
export function cleanUp() {
  withDb((db) => {
    for (const u of made.splice(0)) {
      db.prepare("DELETE FROM user WHERE id = ?").run(u);
      db.prepare("DELETE FROM rate_limit WHERE key = ?").run(`mfa:${u}`);
    }
  });
}
