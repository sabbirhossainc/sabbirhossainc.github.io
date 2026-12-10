import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";
const TURNSTILE = "https://challenges.cloudflare.com";
// Umami (D52). Vercel Web Analytics and Speed Insights load their script from
// va.vercel-scripts.com and post back to this origin.
const UMAMI = process.env.UMAMI_URL ?? "https://stats.sabbirhossain.dev";
const VERCEL_SCRIPTS = "https://va.vercel-scripts.com";

/**
 * Baseline Content Security Policy. Turnstile needs its script and iframe
 * host. Phase 11 tightens script-src with per-request nonces; until then
 * Next.js's inline bootstrap scripts need 'unsafe-inline'.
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
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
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

export default nextConfig;
