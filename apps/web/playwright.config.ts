import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3100);
export const E2E_AUTH_SECRET = "e2e-better-auth-secret-0123456789abcdefgh";
export const E2E_OWNER_GITHUB_ID = "424242";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "on-first-retry" },
  // "en" runs every spec but bangla.spec.ts; "bn" runs only that one, with a
  // Bangla browser so the Accept-Language hint can be checked too.
  projects: [
    {
      name: "en",
      testIgnore: /bangla.spec.ts/,
      use: { ...devices["Desktop Chrome"], locale: "en-US" },
    },
    {
      name: "bn",
      testMatch: /bangla.spec.ts/,
      use: { ...devices["Desktop Chrome"], locale: "bn-BD" },
    },
  ],
  webServer: {
    // Bangla is flipped live in the throwaway database first (see the script).
    command: `pnpm --filter @portfolio/db exec tsx scripts/e2e-bn-live.ts && pnpm build && pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    // Throwaway values so the production build can start against local.db.
    env: {
      SECRET_BOX_KEY: process.env.SECRET_BOX_KEY ?? "ZTJlLW9ubHktc2VjcmV0LWJveC1rZXktMzItYnl0ZXM=",
      ANALYTICS_SECRET: process.env.ANALYTICS_SECRET ?? "e2e-analytics-secret",
      OWNER_EMAIL: process.env.OWNER_EMAIL ?? "owner@localhost",
      // Cloudflare's documented always-pass Turnstile test keys.
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
      TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
      // Admin: sessions are made by e2e/admin.spec.ts directly in local.db.
      BETTER_AUTH_SECRET: E2E_AUTH_SECRET,
      BETTER_AUTH_URL: `http://localhost:${PORT}`,
      GITHUB_CLIENT_ID: "e2e-client-id",
      GITHUB_CLIENT_SECRET: "e2e-client-secret",
      OWNER_GITHUB_ID: E2E_OWNER_GITHUB_ID,
      // Signed cron routes (Phase 9).
      CRON_SECRET: "e2e-cron-secret",
      // Uploads go to apps/web/.uploads instead of Vercel Blob.
      E2E: "1",
    },
  },
});
