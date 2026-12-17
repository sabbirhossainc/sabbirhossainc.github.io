/**
 * Architecture boundaries (D19, D33, D62), checked in CI with `pnpm deps:check`.
 * Paths are real paths: workspace symlinks resolve to packages/*.
 */
const SDK = "^packages/portfolio-sdk/src";
const CONTRACTS = "^packages/contracts/src";
const DB = "^packages/db/src";
const INTEGRATIONS = "^packages/integrations/src";
const SERVER = "^packages/server/src";
const THEMES = "^packages/ui-theme-[^/]+/";
const TEST = "\.(test|spec)\.tsx?$";

module.exports = {
  forbidden: [
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
    {
      name: "no-unresolvable",
      comment:
        "An import of a package the importer doesn't declare can't resolve: fail, don't skip.",
      severity: "error",
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: "sdk-is-pure",
      comment: "The SDK depends on ports only: no database, vendors, Next.js or React.",
      severity: "error",
      from: { path: SDK, pathNot: TEST },
      to: {
        path: [
          DB,
          INTEGRATIONS,
          "^apps/",
          "node_modules/(drizzle-orm|@libsql|next|react|react-dom)/",
        ],
      },
    },
    {
      name: "contracts-are-framework-free",
      comment:
        "View models import zod only; the React-typed Theme lives in contracts/src/theme.ts.",
      severity: "error",
      from: { path: CONTRACTS, pathNot: ["theme\.ts$", TEST] },
      to: { dependencyTypesNot: ["local"], pathNot: "node_modules/zod/" },
    },
    {
      name: "contracts-stand-alone",
      severity: "error",
      from: { path: CONTRACTS },
      to: { path: [SDK, DB, INTEGRATIONS, "^apps/"] },
    },
    {
      name: "themes-see-contracts-only",
      comment: "A theme may import contracts, ui primitives and React, nothing else (D62).",
      severity: "error",
      from: { path: THEMES },
      to: { path: [SDK, DB, INTEGRATIONS, "^apps/", "node_modules/(drizzle-orm|@libsql)/"] },
    },
    {
      name: "adapters-dont-cross",
      severity: "error",
      from: { path: DB },
      to: { path: [INTEGRATIONS, "^apps/"] },
    },
    {
      name: "integrations-dont-touch-db",
      severity: "error",
      from: { path: INTEGRATIONS },
      to: { path: [DB, "^apps/"] },
    },
    {
      name: "server-package-is-next-free",
      comment:
        "The shared composition root serves two Next.js apps; the Next-specific adapters (cache) stay in each app.",
      severity: "error",
      from: { path: SERVER },
      to: { path: ["^apps/", "node_modules/(next|react|react-dom)/"] },
    },
    {
      name: "owner-minted-by-guard-only",
      comment: "Only the guard may create an Owner.",
      severity: "error",
      from: { pathNot: ["^apps/admin/src/server/guard\.ts$", SDK] },
      to: { path: `${SDK}/(internal|domain/owner)\.ts$` },
    },
    {
      name: "test-kit-in-tests-only",
      severity: "error",
      from: { pathNot: [TEST, `${SDK}/testing/`] },
      to: { path: `${SDK}/testing/` },
    },
    {
      name: "ui-never-touches-data",
      comment: "Pages, components and themes in an app go through server/ (loaders, actions).",
      severity: "error",
      from: { path: "^apps/(web|admin)/src/(app|components|themes)/" },
      to: { path: [SDK, DB, INTEGRATIONS, SERVER] },
    },
    {
      name: "only-the-container-picks-adapters",
      severity: "error",
      from: {
        path: "^apps/(web|admin)/src/",
        pathNot: "^apps/(web|admin)/src/server/container\.ts$",
      },
      to: { path: [DB, INTEGRATIONS] },
    },
    {
      name: "apps-dont-cross",
      comment:
        "The public site and the admin are separate apps; they share code only through packages.",
      severity: "error",
      from: { path: "^apps/web/" },
      to: { path: "^apps/admin/" },
    },
    {
      name: "apps-dont-cross-back",
      severity: "error",
      from: { path: "^apps/admin/" },
      to: { path: "^apps/web/" },
    },
    {
      name: "admin-never-loads-the-public-theme",
      comment: "The admin's look is its own (spec: admin-appearance).",
      severity: "error",
      from: { path: "^apps/admin/" },
      to: { path: THEMES },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: ["\.next/", "/node_modules/", "/dist/", "/dist-stories/", "drizzle/meta"] },
    tsPreCompilationDeps: true,
    combinedDependencies: false,
    tsConfig: { fileName: "apps/web/tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      extensions: [".ts", ".tsx", ".js", ".mjs", ".cjs", ".json"],
      mainFields: ["module", "main", "types"],
    },
  },
};
