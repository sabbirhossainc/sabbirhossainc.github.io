import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const stub = (f: string) => fileURLToPath(new URL(`./stubs/${f}`, import.meta.url));

/** Stories run outside Next.js: next/link and next/navigation get tiny stand-ins. */
export default defineConfig({
  plugins: [tailwindcss()],
  resolve: {
    alias: [
      { find: /^next\/link$/, replacement: stub("link.tsx") },
      { find: /^next\/navigation$/, replacement: stub("navigation.ts") },
    ],
  },
});
