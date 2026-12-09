import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Internal workspace packages ship TypeScript source; Next.js compiles them (D33).
  transpilePackages: [
    "@portfolio/portfolio-sdk",
    "@portfolio/contracts",
    "@portfolio/db",
    "@portfolio/integrations",
  ],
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
