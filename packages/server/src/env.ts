import "server-only";

type Source = Record<string, string | undefined>;

/**
 * Server environment, shared by the public site and the admin. Each value is
 * read on first use and then kept. Production refuses a missing secret at the
 * moment it is first needed, so each app only has to set the keys its own code
 * reads (the public site needs no GitHub OAuth app, the admin no Turnstile keys).
 */
export function readEnv(source: Source = process.env) {
  const prod = source.NODE_ENV === "production";
  const need = (name: string, devDefault: string) => () => {
    const v = source[name];
    if (v) return v;
    if (prod) throw new Error(`Missing environment variable ${name}`);
    return devDefault;
  };
  const opt = (name: string, fallback: string) => () => source[name] ?? fallback;
  return lazy({
    DATABASE_URL: opt("DATABASE_URL", "file:../../packages/db/local.db"),
    DATABASE_AUTH_TOKEN: () => source.DATABASE_AUTH_TOKEN,
    /** 32 bytes, base64: `openssl rand -base64 32`. Dev uses a fixed throwaway key. */
    SECRET_BOX_KEY: need("SECRET_BOX_KEY", "ZGV2LW9ubHktc2VjcmV0LWJveC1rZXktMzItYnl0ZXM="),
    ANALYTICS_SECRET: need("ANALYTICS_SECRET", "dev-analytics-secret"),
    OWNER_EMAIL: need("OWNER_EMAIL", "owner@localhost"),
    /** Cloudflare Turnstile. Dev uses Cloudflare's always-pass test keys. */
    TURNSTILE_SITE_KEY: need("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "1x00000000000000000000AA"),
    TURNSTILE_SECRET_KEY: need("TURNSTILE_SECRET_KEY", "1x0000000000000000000000000000000AA"),
    /** Without a key, owner emails are printed to the log instead of sent. */
    RESEND_API_KEY: () => source.RESEND_API_KEY,
    RESEND_FROM: opt("RESEND_FROM", "sabbirhossain.dev <contact@sabbirhossain.dev>"),
    /**
     * Better Auth: signs the admin's session cookies and encrypts OAuth tokens.
     * The public site needs it too, to decrypt the owner's GitHub token for cron.
     */
    BETTER_AUTH_SECRET: need("BETTER_AUTH_SECRET", "dev-only-better-auth-secret-0123456789abcdef"),
    /** The admin's origin (production: https://admin.sabbirhossain.dev). */
    BETTER_AUTH_URL: opt("BETTER_AUTH_URL", "http://localhost:3001"),
    /**
     * The public site's origin: the admin's "View site" link and the cache
     * refresh endpoint point here.
     */
    SITE_URL: () => trimSlash(source.SITE_URL ?? "http://localhost:3000"),
    /** Shared by both apps: the admin sends it to the public /api/revalidate. */
    REVALIDATE_SECRET: need("REVALIDATE_SECRET", "dev-only-revalidate-secret"),
    /** GitHub OAuth app. Without it the sign-in button explains what is missing. */
    GITHUB_CLIENT_ID: opt("GITHUB_CLIENT_ID", ""),
    GITHUB_CLIENT_SECRET: opt("GITHUB_CLIENT_SECRET", ""),
    /** The only GitHub account allowed in (numeric id from api.github.com/users/<login>). */
    OWNER_GITHUB_ID: need("OWNER_GITHUB_ID", "0"),
    /** Vercel Blob. Without it, uploads go to the local uploads folder (never in production). */
    BLOB_READ_WRITE_TOKEN: () => source.BLOB_READ_WRITE_TOKEN,
    /** Local uploads folder, shared by both apps in development. Default: <repo>/.uploads. */
    UPLOADS_DIR: () => source.UPLOADS_DIR,
    /** GitHub login whose public repos the import lists when no token is available. */
    GITHUB_OWNER_LOGIN: opt("GITHUB_OWNER_LOGIN", "sabbirhossainc"),
    /** Bearer secret for /api/cron/*; GitHub Actions sends it. Empty = cron routes answer 404. */
    CRON_SECRET: opt("CRON_SECRET", ""),
    /** Umami (D52). All four set = the Umami source and its script switch on. */
    UMAMI_URL: opt("UMAMI_URL", "https://stats.sabbirhossain.dev"),
    UMAMI_WEBSITE_ID: opt("NEXT_PUBLIC_UMAMI_WEBSITE_ID", ""),
    UMAMI_API_USERNAME: opt("UMAMI_API_USERNAME", ""),
    UMAMI_API_PASSWORD: opt("UMAMI_API_PASSWORD", ""),
    PRODUCTION: () => prod,
  });
}

export type Env = ReturnType<typeof readEnv>;

export const env: Env = readEnv();

function trimSlash(url: string) {
  return url.replace(/\/+$/, "") || "/";
}

/** An object whose properties run their reader once, on first access. */
function lazy<T extends Record<string, () => unknown>>(
  readers: T,
): { readonly [K in keyof T]: ReturnType<T[K]> } {
  const out = {} as { [K in keyof T]: ReturnType<T[K]> };
  for (const key of Object.keys(readers) as (keyof T)[]) {
    let done = false;
    let value: unknown;
    Object.defineProperty(out, key, {
      enumerable: true,
      get() {
        if (!done) {
          value = readers[key]!();
          done = true;
        }
        return value;
      },
    });
  }
  return out;
}
