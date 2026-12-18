# Design

## Context

See proposal.md (Why). The admin is already separated by host, but not by code or deployment:

- **Routing.** `apps/web/src/proxy.ts` uses `server/host-rule.ts`: with `ADMIN_HOST=admin.sabbirhossain.dev` (production), the admin host serves only `/admin` (its `/` redirects there) and the public host returns 404 for `/admin`. Without it (local, previews) one host serves both. The proxy also gates `/admin` (`checkOwner`: signed-out → sign-in, not-owner → 404, needs-factor → verify) and adds the nonce CSP from `server/csp.ts`. `next.config.ts` gives every non-admin path the public CSP.
- **Auth.** Better Auth (`server/auth.ts`) with GitHub OAuth, `baseURL = BETTER_AUTH_URL`, which production already sets to `https://admin.sabbirhossain.dev`. So OAuth callbacks and the passkey relying party are tied to the admin host, not to the deployment. Only admin code imports auth. The public side touches it only through the `api/auth` route.
- **Code the admin uses** (import survey): `server/guard` (23 imports), `server/container` (20), `server/admin/*`, `components/admin/*`, `lib/notify` (admin only), `lib/uploads`, `server/auth`, `server/env`, `components/providers/document`. The preview page also uses `themes/registry`, `themes/page-renderer`, `server/loaders/{home,shell}` and `server/actions/search`. Nothing in the public tree imports admin code.
- **Composition root.** `server/container.ts` (D19, "the only file that picks concrete adapters") builds `PortfolioDeps` from `server/env.ts` and injects `NextCacheInvalidator` (`server/cache.ts`: `updateTag`, falling back to `revalidateTag(tag, "max")`). The public cron route (`api/cron/[job]`) also needs it, including `githubToken`, which decrypts the owner's GitHub token with Better Auth's `symmetricDecrypt` and `BETTER_AUTH_SECRET`.
- **Uploads.** Production uses Vercel Blob. Locally `LocalFsStorage` writes to `${cwd}/.uploads`, served by `apps/web/src/app/uploads/[...key]`. The 4.4 MB server-action body limit in `next.config.ts` exists for admin uploads.
- **Styling.** `Document` loads `globals.css` (which imports `@portfolio/ui-theme-default/theme.css`) and the JetBrains Mono and Noto Sans Bengali font variables for both root layouts. The admin has no theme toggle; it follows the system via the shared `ThemeProvider`.
- **Delivery.** `deploy.yml` migrates, then runs `vercel pull/build/deploy --prebuilt` for one project (`VERCEL_PROJECT_ID`), then smoke-tests `SITE_URL`. `ci.yml` runs turbo tasks and one Playwright job for `@portfolio/web` (admin specs included, with `BETTER_AUTH_URL=http://localhost:3200`). `.dependency-cruiser.cjs` pins `owner-minted-by-guard-only` to `apps/web/src/server/guard.ts`. `deps:check` scans `packages apps/web/src`.

## Goals / Non-Goals

**Goals:**

- Move the admin with behaviour unchanged (same URLs, gate, sign-in methods, features). The only intended visible difference is the new admin look.
- Keep one composition root and one env schema, shared by both apps through a package.
- Keep the shared shadcn/ui library (`packages/ui`, `radix-nova`) as the single component set for both apps.

**Non-Goals:**

- No new admin features, no screen redesign beyond tokens and font.
- No move of the cron routes, the analytics beacon (`/api/v1/events`) or the résumé PDF route. They stay public.
- No change to the database schema, the SDK's ports, or the theme contract (D62).

## Decisions

### D1. A new app `apps/admin`, URLs kept under `/admin`

`apps/admin` (`@portfolio/admin`) is a Next.js 16.5.1 app with the same toolchain as `apps/web` (React 19.3, Tailwind 4.3.5 via `@tailwindcss/turbopack`, ESLint config, Vitest, Playwright). Its `src/app` keeps the `admin/` segment, so every path stays `/admin/...`, and `api/auth/[...all]` moves with it. A root `app/page.tsx` is not added: the proxy redirects `/` to `/admin` and 404s everything outside `/admin` and `/api/auth` (the admin-host half of today's `hostRule`).

What moves, with `git mv` to keep history: `app/admin/**`, `app/api/auth/**`, `components/admin/**`, `server/admin/**`, `server/{auth,guard,owner-check,verify-url,csp}.ts`, `lib/{notify,uploads}.ts`, and the admin half of `proxy.ts`. `apps/web` keeps the public half of the proxy. `host-rule.ts` and `ADMIN_HOST` go away, since each app now only ever serves its own host. On the public app, `/admin/*` and `/api/auth/*` simply don't exist. A small proxy rule returns the same plain 404 (no locale redirect) for those prefixes, so the public site never confirms an admin exists.

_Alternative considered:_ serve admin routes at the root of the admin host (`/articles`). Rejected: it breaks bookmarks and the e2e suite, and changes Better Auth's callback paths for no user benefit.

### D2. Shared composition root in `packages/server`

New package `@portfolio/server` with `env.ts` (the current schema, unchanged keys) and `createContainer({ cache })`, which builds `PortfolioDeps` exactly as today but takes the `CacheInvalidator` as an argument. It also exports `getDb`, `githubToken` and `localUploads`. Each app keeps a thin `src/server/container.ts` that calls `createContainer` with its own invalidator and memoises the client. It is `server-only`. It may import `@portfolio/db`, `@portfolio/integrations`, `@portfolio/portfolio-sdk` and `better-auth/crypto`, but not `next/*` (the Next-specific invalidators stay in the apps). The D19 comment moves with it.

_Alternative considered:_ duplicate `container.ts`/`env.ts` in each app. Rejected: two composition roots drift, and D19 says there is one.

### D3. Cross-app cache refresh over HTTP

- **Public app:** `POST /api/revalidate`. It needs `Authorization: Bearer ${REVALIDATE_SECRET}`, compared in constant time, and a JSON body `{ tags: string[] }` with 1–50 string tags of at most 128 characters each. It calls `revalidateTag(tag, { expire: 0 })` for each tag (the installed Next.js docs name this form for invalidations from another service: the next request is a blocking miss, with no stale window) and answers `204`. Other methods → 405, a bad secret → 401, a bad body → 400. The response is `no-store`, and the route is excluded from the i18n proxy.
- **Admin app:** `HttpCacheInvalidator` implements the SDK's `CacheInvalidator`. It POSTs the deduplicated tags to `${SITE_URL}/api/revalidate` with a 5-second timeout and one retry. A failure must not lose the action's result (for example a new item's id, returned after the SDK invalidates), so the invalidator does not throw inside an admin action. The admin's `toResult` wrapper (`server/admin/result.ts`) runs each action in an `AsyncLocalStorage` scope, where final failures are collected. After the action, the wrapper records an audit entry (`cache.refresh_failed`, tags) and adds a `warning` to the successful `ActionResult` (a new optional, additive field in `@portfolio/contracts`), which `lib/notify` shows as a warning toast next to the success. Outside a scope (any code path not using the wrapper), a final failure throws a typed `CacheRefreshFailed` carrying the tags. The SDK writes data before calling `cache.invalidate`, so a failed refresh never rolls back a save. Task 4.1 confirms this order per use case.
- **Public in-process jobs** (cron publish, sync) keep `NextCacheInvalidator` (`updateTag` → `revalidateTag`). The cron route is a route handler, so it takes the fallback path. That path changes from `"max"` to `{ expire: 0 }`, so scheduled publishes show on the next request (spec: scheduled publish).
- `translation-actions.ts`'s `revalidatePath("/admin")` stays in the admin. It refreshes admin pages only.

_Alternatives considered:_ a shared remote cache handler (`cacheHandlers` / `use cache: remote`) both apps write to. Rejected: it means new infrastructure (Redis/KV) on a free plan, and the public pages' cache isn't the admin's to own. Time-based revalidation only: rejected, because edits would take minutes to appear.

### D4. Theme controls leave the admin; the public theme is chosen in code

The owner's decision: the public theme is controlled from the web codebase. So:

- **Admin:** the Settings page loses its "UI theme" section (active theme picker plus preview links) and its "Colour scheme default" section. `/admin/preview` is deleted; it was reachable only from those links. The admin no longer imports the theme registry, loaders or search actions.
- **Public:** `src/themes/active.ts` names the active theme in code (`ACTIVE_THEME = "default"`) and resolves it through the registry, so an unregistered name still falls back to the default theme. `server/public.ts` stops reading `site.theme`. Changing theme means a code change and a deploy.
- **Left in place:** the SDK's `site.theme` and `theme.default` setting keys and their seed values. Removing them would touch the SDK contract tests and the database for no user-visible gain. They are simply no longer read or edited. (The public site never read `theme.default`; the colour-scheme default is set in its `ThemeProvider`.)
- **No preview:** no public `/preview` route and no `PREVIEW_SECRET`. A preview can come back later as a web-only, dev-time tool if wanted.

_Alternatives considered (before the owner's decision):_ move the preview to the public app behind signed links, and share the theme list through a constant or an endpoint. Both were dropped with the admin's theme controls.

### D5. Admin look: preset theme + font, shared radix-nova components, pointer rule

- `apps/admin/components.json` mirrors `apps/web`'s (`style: "radix-nova"`, `iconLibrary: "lucide"`, `cssVariables: true`, `css: "src/app/globals.css"`, same `menuAccent`) with `baseColor: "mist"` and `menuColor: "default-translucent"` recorded from the preset. Components keep coming from `@portfolio/ui`.
- `apps/admin/src/app/globals.css`: `tailwindcss`, `tw-animate-css`, `shadcn/tailwind.css`, `@source` for `packages/ui/src` and the admin's own `src`, `@custom-variant dark`, the standard shadcn `@theme inline` colour/radius mapping, and `@layer base` (`border-border outline-ring/50`, `bg-background text-foreground`). No import of `@portfolio/ui-theme-default`.
- Tokens and font come from the shadcn CLI, so they match the preset exactly rather than being hand-copied: `pnpm --filter @portfolio/admin exec shadcn apply b7DMt9OZ0 --only theme,font`. It writes the mist/green `:root` and `.dark` values and the Space Grotesk font setup. Task 3.2 first runs it in a scratch copy and inspects the diff, because `apply` may also touch the layout file and `components.json`. Anything it changes beyond tokens, font and those two files is reverted.
- Pointer cursor: the rule `shadcn init --pointer` adds, put into the admin's base layer by hand (`apply` has no `--pointer` flag). `--pointer` is forwarded to the registry's `init` item, so the rule was taken from that item for this preset with `pointer=true`: `button:not(:disabled), [role="button"]:not(:disabled) { cursor: pointer; }`.
- Fonts: the admin's own `src/fonts.ts` loads Space Grotesk (the preset font; headings inherit) and Noto Sans Bengali (`preload: false`) for Bangla fields in translation forms. Its own `Document` (`src/components/document.tsx`) applies them, with a `ThemeProvider` (`defaultTheme="system"`, as today), `TooltipProvider` and `Toaster`. No `MotionProvider` (admin is "no motion").

_Alternative considered:_ hand-copy preset values. Rejected: the CLI is the source of truth for presets, and `shadcn apply` can re-run later.

### D6. Uploads and server-action limits

- `localUploads` reads `UPLOADS_DIR`. By default this is the repo-root `.uploads`, resolved as `../../.uploads` from the app's working directory (both apps run from `apps/<name>`; a path based on the package's own location isn't reliable once Next bundles it), so the local admin writes where the local public app serves from. `.uploads/` is gitignored at the root. Production is unchanged (Blob).
- The 4.4 MB `serverActions.bodySizeLimit` moves to `apps/admin/next.config.ts`. The public app drops it (back to the 1 MB default; the public contact form sends text only).

### D7. Environment per app

Both apps parse the same `@portfolio/server` env schema (its `need()` only throws in production for keys that are read). Production values per Vercel project:

- **Both (required):** `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `SECRET_BOX_KEY`, `OWNER_EMAIL` and `ANALYTICS_SECRET` (the shared container reads all three at start; only the public site uses the analytics secret, but the admin must still set it, to the same value), `REVALIDATE_SECRET`, `BETTER_AUTH_SECRET` and `OWNER_GITHUB_ID` (the admin signs sessions and checks the owner; the public cron reads and decrypts the owner's stored GitHub token), `BLOB_READ_WRITE_TOKEN`.
- **Both (optional):** `RESEND_API_KEY`/`RESEND_FROM` (the contact form emails from the public site; MFA and security notices from the admin), `GITHUB_OWNER_LOGIN`.
- **Admin only:** `SITE_URL` (refresh endpoint and "View site"; the public site doesn't read it), `BETTER_AUTH_URL`, `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET`, `UMAMI_API_USERNAME`/`UMAMI_API_PASSWORD` (the analytics screen).
- **Public only:** `NEXT_PUBLIC_TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET_KEY`, `CRON_SECRET`, `NEXT_PUBLIC_UMAMI_WEBSITE_ID`/`UMAMI_URL` (the tracking script; the admin's analytics screen also needs the website id and URL when Umami is on).

Checked against the code during apply (task 6.4): every `env.*` reader in `apps/web/src`, `apps/admin/src` and `packages/server/src`, and the e2e runs, which start each app in production mode with only its own keys. `ADMIN_HOST` is deleted everywhere.

### D8. Dependency rules

`deps:check` scans `packages apps/web/src apps/admin/src`. `owner-minted-by-guard-only` points at `apps/admin/src/server/guard.ts`. New rule `apps-dont-cross`: `^apps/web/` ↛ `^apps/admin/` and the reverse. New rule `server-package-is-framework-free-of-next`: `packages/server` ↛ `node_modules/next/`.

### D9. Delivery

- **Turbo** picks up `apps/admin` through `pnpm-workspace.yaml` (`apps/*`). The root `dev` runs both (`next dev -p 3000` / `-p 3001`).
- **CI:** the e2e job becomes a matrix over `@portfolio/web` and `@portfolio/admin`. The admin's Playwright config starts both apps (`webServer` array: public on 3200, admin on 3201, `SITE_URL=http://localhost:3200`, `BETTER_AUTH_URL=http://localhost:3201`, shared `REVALIDATE_SECRET`), so the refresh specs run end to end. The admin specs (`admin.spec.ts`, `admin-session.ts`, the admin parts of `security.spec.ts`, `phase9.spec.ts` if admin-bound) move to `apps/admin/e2e`. Required status check names in `.github/rulesets` are updated if they change.
- **Deploy:** one approved job: migrate once, then `vercel pull/build/deploy --prebuilt` for the public project (`VERCEL_PROJECT_ID`), then for the admin project (`VERCEL_ADMIN_PROJECT_ID`, root directory `apps/admin`, Git deploys off via its own `vercel.json`). Public goes first so the refresh endpoint exists before the admin calls it. Smoke tests: public `/` is 200 and `/admin` is 404; the admin host `/` redirects to `/admin`, and `/admin` redirects to `/admin/sign-in`.

## Risks / Trade-offs

- [Between the first split deploy and the domain move, `admin.sabbirhossain.dev` returns 404] → accepted admin-only downtime of a few minutes, done by the owner in one sitting (Migration Plan steps 3–4). Visitors are unaffected, and rollback is immediate.
- [The admin's `*.vercel.app` URL fails GitHub OAuth and passkeys (`BETTER_AUTH_URL` is the admin host)] → pre-domain verification covers only page load and redirect-to-sign-in. Full sign-in is checked right after the domain move, with the rollback below ready.
- [A refresh that fails silently leaves the public site stale] → typed error, owner-visible warning, audit entry, one retry (D3). Cache lifetimes still bound staleness.
- [`REVALIDATE_SECRET` leaks and someone floods invalidations] → the endpoint only expires named tags (no data exposure), with bounded tag count and size. Rotation is a redeploy of both projects. Acceptable for a personal site.
- [`shadcn apply` rewrites more than tokens and font] → scratch-copy dry run and diff review (task 3.2).
- [Moving files breaks `@/` imports in subtle places, such as the Settings page's use of the public theme registry (found during apply, resolved by D4)] → the import survey above lists every cross-boundary import, `deps:check` enforces the boundary, and `pnpm typecheck` covers the rest.
- [Two Vercel projects double build minutes and the 5000-upload/day limit] → both deploys use `--archive=tgz`, as today.

## Migration Plan

1. Merge the code (both apps deployable). With `ADMIN_HOST` still set on the old project, nothing changes for visitors yet.
2. Create the admin Vercel project (root `apps/admin`), set its env (D7) and add `VERCEL_ADMIN_PROJECT_ID` and `REVALIDATE_SECRET` to the `production` environment secrets. Set `REVALIDATE_SECRET` on the public project.
3. Run the deploy workflow: the public project ships with `/api/revalidate` and without admin routes. The admin project ships to its `*.vercel.app` URL. From here until step 4, `admin.sabbirhossain.dev` still points at the public project, which now 404s `/admin`. **The admin is unreachable for those minutes. This is accepted: there is one user (the owner, doing the cutover), and visitors are unaffected.** Steps 3 and 4 run in one sitting.
4. Move `admin.sabbirhossain.dev` to the admin project in Vercel. Verify sign-in (GitHub, then passkey or TOTP) and an edit showing up on the public site.
5. Remove `ADMIN_HOST` and the admin-only env vars from the public project.

**Rollback:** move the domain back and redeploy the previous public build from Vercel's deployment list (it still contains the admin). Data is untouched either way.
