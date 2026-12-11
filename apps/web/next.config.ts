import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";
const TURNSTILE = "https://challenges.cloudflare.com";
// Umami (D52). Vercel Web Analytics and Speed Insights load their script from
// va.vercel-scripts.com and post back to this origin.
const UMAMI = process.env.UMAMI_URL ?? "https://stats.sabbirhossain.dev";
const VERCEL_SCRIPTS = "https://va.vercel-scripts.com";

/**
 * Content Security Policy for the public site. Next.js streams its React
 * payload and the theme bootstrap as inline scripts, and SRI hashes don't
 * cover those. A nonce would cover them but forces every page to render
 * dynamically (no static shell, no CDN cache, no PPR), which would undo the
 * caching the performance targets rely on. So public pages keep
 * 'unsafe-inline' for scripts; the risk is bounded because stored Markdown is
 * sanitised, JSON-LD escapes "<", and nothing user-supplied reaches a script.
 * /admin is dynamic and owner-only, so src/proxy.ts gives it a strict
 * nonce-based policy instead (see server/csp.ts).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${TURNSTILE} ${UMAMI} ${VERCEL_SCRIPTS}${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  `connect-src 'self' ${TURNSTILE} ${UMAMI}${dev ? " ws:" : ""}`,
  `frame-src ${TURNSTILE}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: {
    serverActions: {
      // Admin uploads: 4 MB files plus multipart overhead, under Vercel's
      // 4.5 MB request limit. The default (1 MB) refused larger images before
      // the action ran, so the form got a bare server error (src/lib/uploads.ts).
      bodySizeLimit: "4.4mb",
    },
  },
  partialPrefetching: true,
  // Internal workspace packages ship TypeScript source; Next.js compiles them (D33).
  transpilePackages: [
    "@portfolio/portfolio-sdk",
    "@portfolio/contracts",
    "@portfolio/db",
    "@portfolio/integrations",
    "@portfolio/ui",
    "@portfolio/ui-theme-default",
  ],
  async headers() {
    return [
      {
        // Every path, /admin included.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // HTTPS only for two years, subdomains included (stats. is on Vercel too).
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      {
        // /admin gets its own policy from the proxy.
        source: "/((?!admin).*)",
        headers: [{ key: "Content-Security-Policy", value: csp }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// i18n/request.ts reads the locale from the [locale] root param (D45).
export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
