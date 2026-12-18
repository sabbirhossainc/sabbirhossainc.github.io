import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: [
      // `server-only` throws outside a server bundle; in tests the code is server code.
      {
        find: /^server-only$/,
        replacement: fileURLToPath(new URL("./test/server-only.ts", import.meta.url)),
      },
    ],
  },
  test: { include: ["test/**/*.test.ts"] },
});
