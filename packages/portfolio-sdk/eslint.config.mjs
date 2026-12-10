// SDK layering (D19): domain ← schemas ← ports ← services ← client.
// Builders depend on domain only. testing/ and the entry files may import anything.
import boundaries from "eslint-plugin-boundaries";
import tseslint from "typescript-eslint";

const layer = (type) => ({ type, pattern: `src/${type}`, partialMatch: false });

export default tseslint.config(
  { ignores: ["**/*.test.ts"] },
  {
    files: ["src/**/*.ts"],
    languageOptions: { parser: tseslint.parser },
    plugins: { boundaries },
    settings: {
      "boundaries/root-path": import.meta.dirname,
      "import/resolver": { node: { extensions: [".ts", ".js"] } },
      "boundaries/elements": [
        ...["domain", "schemas", "ports", "services", "builders", "client", "testing"].map(layer),
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "allow",
          policies: [
            {
              from: { element: { type: "domain" } },
              disallow: {
                to: {
                  element: {
                    types: ["schemas", "ports", "services", "builders", "client", "testing"],
                  },
                },
              },
            },
            {
              from: { element: { type: "schemas" } },
              disallow: {
                to: { element: { types: ["ports", "services", "builders", "client", "testing"] } },
              },
            },
            {
              from: { element: { type: "ports" } },
              disallow: {
                to: { element: { types: ["services", "builders", "client", "testing"] } },
              },
            },
            {
              from: { element: { type: "services" } },
              disallow: { to: { element: { types: ["builders", "client", "testing"] } } },
            },
            {
              from: { element: { type: "builders" } },
              disallow: {
                to: { element: { types: ["schemas", "ports", "services", "client", "testing"] } },
              },
            },
            {
              from: {
                element: {
                  types: ["domain", "schemas", "ports", "services", "builders", "client"],
                },
              },
              disallow: { to: { element: { type: "testing" } } },
            },
          ],
        },
      ],
    },
  },
);
