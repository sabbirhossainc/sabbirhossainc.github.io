import "server-only";

/** Server environment, read once. Production refuses to start without secrets. */
function read() {
  const prod = process.env.NODE_ENV === "production";
  const need = (name: string, devDefault: string) => {
    const v = process.env[name];
    if (v) return v;
    if (prod) throw new Error(`Missing environment variable ${name}`);
    return devDefault;
  };
  return {
    DATABASE_URL: process.env.DATABASE_URL ?? "file:../../packages/db/local.db",
    DATABASE_AUTH_TOKEN: process.env.DATABASE_AUTH_TOKEN,
    /** 32 bytes, base64: `openssl rand -base64 32`. Dev uses a fixed throwaway key. */
    SECRET_BOX_KEY: need("SECRET_BOX_KEY", "ZGV2LW9ubHktc2VjcmV0LWJveC1rZXktMzItYnl0ZXM="),
    ANALYTICS_SECRET: need("ANALYTICS_SECRET", "dev-analytics-secret"),
    OWNER_EMAIL: need("OWNER_EMAIL", "owner@localhost"),
    /** Cloudflare Turnstile. Dev uses Cloudflare's always-pass test keys. */
    TURNSTILE_SITE_KEY: need("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "1x00000000000000000000AA"),
    TURNSTILE_SECRET_KEY: need("TURNSTILE_SECRET_KEY", "1x0000000000000000000000000000000AA"),
    /** Without a key, owner emails are printed to the log instead of sent. */
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    RESEND_FROM: process.env.RESEND_FROM ?? "sabbirhossain.dev <contact@sabbirhossain.dev>",
  };
}

export const env = read();
