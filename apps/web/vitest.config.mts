import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const stub = (name: string) => fileURLToPath(new URL(`./test/stubs/${name}`, import.meta.url));

/**
 * Contract tests (Phase 10): every loader's output, built from a seeded
 * database, is parsed with its view-model schema. Next.js internals that only
 * exist inside a server build are stubbed; the loaders themselves are real.
 */
export default defineConfig({
  resolve: {
    alias: [
      { find: /^server-only$/, replacement: stub("server-only.ts") },
      { find: /^next\/cache$/, replacement: stub("next-cache.ts") },
      { find: /^next\/server$/, replacement: stub("next-server.ts") },
      { find: /^@\//, replacement: fileURLToPath(new URL("./src/", import.meta.url)) },
    ],
  },
  test: {
    include: ["test/**/*.test.ts"],
    globalSetup: ["test/global-setup.ts"],
    testTimeout: 30_000,
  },
});
