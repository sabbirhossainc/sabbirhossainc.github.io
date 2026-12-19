import { defineConfig, devices } from "@playwright/test";

/**
 * The admin's e2e run starts both apps, so a save in the admin can be seen on
 * the public site (spec: content-cache-refresh):
 *   3200  the public site
 *   3201  the admin, refreshing 3200
 *   3202  the same admin build, pointed at a public site that isn't there, for
 *         the "didn't refresh" warning
 * Both use packages/db/local.db and the repo's .uploads folder.
 */
export const PUBLIC_URL = "http://localhost:3200";
export const ADMIN_PORT = Number(process.env.PORT ?? 3201);
export const BROKEN_REFRESH_URL = "http://localhost:3202";
export const E2E_AUTH_SECRET = "e2e-better-auth-secret-0123456789abcdefgh";
export const E2E_OWNER_GITHUB_ID = "424242";

// Throwaway values so the production builds can start against local.db.
const shared = {
  // Pinned: process env wins over .env.local, which may point at a remote database.
  DATABASE_URL: "file:../../packages/db/local.db",
  SECRET_BOX_KEY: process.env.SECRET_BOX_KEY ?? "ZTJlLW9ubHktc2VjcmV0LWJveC1rZXktMzItYnl0ZXM=",
  ANALYTICS_SECRET: process.env.ANALYTICS_SECRET ?? "e2e-analytics-secret",
  OWNER_EMAIL: process.env.OWNER_EMAIL ?? "owner@localhost",
  REVALIDATE_SECRET: "e2e-revalidate-secret",
  SITE_URL: PUBLIC_URL,
  E2E: "1",
};
const admin = {
  ...shared,
  // Sessions are made by e2e/admin-session.ts directly in local.db.
  BETTER_AUTH_SECRET: E2E_AUTH_SECRET,
  BETTER_AUTH_URL: `http://localhost:${ADMIN_PORT}`,
  GITHUB_CLIENT_ID: "e2e-client-id",
  GITHUB_CLIENT_SECRET: "e2e-client-secret",
  OWNER_GITHUB_ID: E2E_OWNER_GITHUB_ID,
};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  // One writer at a time on the shared local.db.
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${ADMIN_PORT}`, trace: "on-first-retry" },
  projects: [{ name: "admin", use: { ...devices["Desktop Chrome"], locale: "en-US" } }],
  // Started in order: the third reuses the second's build.
  webServer: [
    {
      command:
        "pnpm --filter @portfolio/web build && pnpm --filter @portfolio/web start --port 3200",
      url: PUBLIC_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: {
        ...shared,
        // Cloudflare's documented always-pass Turnstile test keys.
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
        TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
      },
    },
    {
      command: `pnpm build && pnpm start --port ${ADMIN_PORT}`,
      url: `http://localhost:${ADMIN_PORT}/sign-in`,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      env: admin,
    },
    {
      command: "pnpm start --port 3202",
      url: `${BROKEN_REFRESH_URL}/sign-in`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      // Also the outage server: its analytics calls fail (admin-dashboard spec).
      env: {
        ...admin,
        SITE_URL: "http://localhost:3299",
        BETTER_AUTH_URL: BROKEN_REFRESH_URL,
        E2E_BREAK_ANALYTICS: "1",
      },
    },
  ],
});
