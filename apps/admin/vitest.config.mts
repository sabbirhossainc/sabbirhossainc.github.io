import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const stub = (name: string) => fileURLToPath(new URL(`./test/stubs/${name}`, import.meta.url));

/** Unit tests for the admin's own server code. Next.js internals are stubbed. */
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
    testTimeout: 30_000,
  },
});
