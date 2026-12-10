import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { authDatabase } from "./container";
import { env } from "./env";

/**
 * Better Auth, GitHub only (D20). No email, password or other provider is
 * enabled. Two database hooks refuse anyone but the owner before a row is
 * written: the user must have OWNER_EMAIL and the GitHub account must be
 * OWNER_GITHUB_ID. A session is still only step one: requireOwner() and
 * proxy.ts also want a fresh second factor (D47).
 */
export const auth = betterAuth({
  appName: "sabbirhossain.dev admin",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: authDatabase(),
  emailAndPassword: { enabled: false },
  socialProviders: {
    github: {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
      // Default scopes (read:user, user:email) are enough to read public repos (D39).
      disableSignUp: false,
    },
  },
  account: {
    encryptOAuthTokens: true,
    accountLinking: { enabled: false },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  advanced: {
    useSecureCookies: env.PRODUCTION && env.BETTER_AUTH_URL.startsWith("https://"),
    defaultCookieAttributes: { sameSite: "lax", httpOnly: true },
  },
  trustedOrigins: [env.BETTER_AUTH_URL],
  // Errors raised on the callback itself (for example "access_denied" when the
  // owner cancels on GitHub) land on the sign-in page, not Better Auth's own.
  onAPIError: { errorURL: "/admin/sign-in?error=1" },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const ok = user.email?.toLowerCase() === env.OWNER_EMAIL.toLowerCase();
          if (!ok) console.warn("[auth] refused sign-up for a non-owner email");
          return ok ? { data: user } : false;
        },
      },
    },
    account: {
      create: {
        before: async (account) => {
          const ok = account.providerId === "github" && account.accountId === env.OWNER_GITHUB_ID;
          if (!ok) console.warn("[auth] refused a non-owner GitHub account");
          return ok ? { data: account } : false;
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export const githubConfigured = () => !!(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
