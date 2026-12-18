import type { NextConfig } from "next";

/**
 * The admin app (admin.sabbirhossain.dev). Every page is dynamic and
 * owner-only; src/proxy.ts gives each response a strict nonce-based CSP,
 * noindex and no-store (see server/csp.ts).
 */
const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: {
    serverActions: {
      // Uploads: 4 MB files plus multipart overhead, under Vercel's 4.5 MB
      // request limit. The default (1 MB) refused larger images before the
      // action ran, so the form got a bare server error (src/lib/uploads.ts).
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
    "@portfolio/server",
    "@portfolio/ui",
  ],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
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
