# Tasks

Work on a feature branch off `main` (`feat/split-admin-app`). Ask before every commit. Use `git mv` for every moved file so history follows. Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code (`apps/web/AGENTS.md`).

## 1. Shared server package

- [x] 1.1 Create `packages/server` (`@portfolio/server`, private, `type: module`, exports `./env` and `./container`, `typecheck` script, tsconfig from `@portfolio/config`). Verify: `pnpm install` links it and `pnpm --filter @portfolio/server typecheck` passes.
- [x] 1.2 Move `apps/web/src/server/env.ts` into it unchanged, except deleting `ADMIN_HOST` and inlining the `siteUrl` fallback that `host-rule.ts` provided. Add `REVALIDATE_SECRET`, `PREVIEW_SECRET` (prod-required, fixed dev defaults) and `UPLOADS_DIR`. Verify: a Vitest test in the package covers the dev defaults and that `need()` throws in production for a missing required key.
- [x] 1.3 Move the composition root into `createContainer({ cache })`, plus `getDb`, `githubToken` and `localUploads` (reading `UPLOADS_DIR`, defaulting to the repo-root `.uploads`), and carry the D19 comment over. Leave a thin `apps/web/src/server/container.ts` that passes `NextCacheInvalidator` and memoises. Add `.uploads/` to the root `.gitignore`. Verify: `pnpm --filter @portfolio/web typecheck && pnpm --filter @portfolio/web test` pass, and the public site renders locally as before.
- [x] 1.4 In `.dependency-cruiser.cjs` add the `packages/server ↛ next` rule, and add `transpilePackages: ["@portfolio/server"]` to `apps/web/next.config.ts`. Verify: `pnpm deps:check` passes.

## 2. Admin app skeleton

- [x] 2.1 Scaffold `apps/admin` by hand (not `create-next-app`) to mirror `apps/web`: `package.json` (`@portfolio/admin`, `next dev -p 3001`, same versions; only the deps the admin uses), `tsconfig.json` (`@/*` → `src/*`), `next.config.ts` (transpile the workspace packages, `cacheComponents` as in web, 4.4 MB `serverActions.bodySizeLimit`, security headers, no public CSP), `eslint.config.mjs`, `vitest.config.mts`, `vercel.json` (`git.deploymentEnabled: false`), `next-env.d.ts` gitignored as in web. Verify: `pnpm --filter @portfolio/admin typecheck` passes on an empty `src/app/admin/page.tsx`.
- [x] 2.2 Add `apps/admin/components.json` per design D5 (`radix-nova`, `baseColor: "mist"`, `menuColor: "default-translucent"`, `iconLibrary: "lucide"`, aliases to `@portfolio/ui`). Verify: `pnpm --filter @portfolio/admin exec shadcn info` reads the config without errors.
- [x] 2.3 Write the admin `src/app/globals.css` without the preset values yet (imports, `@source` for `packages/ui/src` and `src`, dark variant, standard shadcn `@theme inline` mapping, base layer) and the admin `src/components/document.tsx` (`ThemeProvider` with system default, `TooltipProvider`, `Toaster`, no motion). Verify: `grep -r "ui-theme-default" apps/admin` returns nothing.

## 3. Admin look (preset b7DMt9OZ0)

- [x] 3.1 Add `apps/admin/src/fonts.ts` (Space Grotesk, plus Noto Sans Bengali with `preload: false`) and apply both variables in the admin `Document`. Verify: an admin page's `<html>` carries both font variables.
- [x] 3.2 In a scratch copy of `apps/admin`, run `pnpm exec shadcn apply b7DMt9OZ0 --only theme,font --yes` and review the diff. Then run it in `apps/admin`, keep only the `:root`/`.dark` tokens, the `@theme inline` font mapping and any font wiring that matches 3.1, and revert anything else (style, icons, components). Verify: `globals.css` holds mist/green token values for both schemes, `components.json` still says `radix-nova` and `lucide`, and `git diff --stat packages/ui` is empty.
- [x] 3.3 Take the pointer-cursor rule `shadcn init --pointer` generates (from the registry init item for the preset with `pointer=true`), copy the pointer-cursor rule it generates into the admin's base layer, and note the source in a comment. Verify: an admin e2e check finds `cursor: pointer` on an enabled button and not on a disabled one.
- [x] 3.4 Add an admin e2e spec for the look: primary button colour is the preset green (not teal `#0b6b63` or brand red), body and `h1` use Space Grotesk, a dark OS preference renders `.dark`, and axe on the sign-in page reports no contrast violations in either scheme. Verify: `pnpm --filter @portfolio/admin e2e -- appearance.spec.ts` passes (runs once group 4 is in).

## 4. Move the admin

- [x] 4.1 `git mv` into `apps/admin/src`: `app/admin/**`, `app/api/auth/**`, `components/admin/**`, `server/admin/**`, `server/{auth,guard,owner-check,verify-url,csp}.ts`, `lib/{notify,uploads}.ts`. Point the admin root layout at the admin `Document`, and give the admin its own `server/container.ts` that calls `createContainer`. While moving, confirm that every SDK use case the admin calls writes before `cache.invalidate` (list the use cases in the PR). Verify: `pnpm --filter @portfolio/admin typecheck` passes and `grep -rn "@/themes\|server/loaders\|server/actions" apps/admin/src` returns only the preview page (handled in 5.3).
- [x] 4.2 Write `apps/admin/src/proxy.ts`: `/` → `/admin`; paths outside `/admin` and `/api/auth` → the plain noindex 404; then today's owner gate, noindex headers and nonce CSP unchanged. Verify: a Vitest unit test covers the routing table (root, other path, `/api/auth`, `/admin` with each `checkOwner` status).
- [x] 4.3 Move the admin e2e specs (`admin.spec.ts`, `admin-session.ts`, the admin cases from `security.spec.ts`, and any admin-bound cases in `phase9.spec.ts` and `growth.spec.ts`) to `apps/admin/e2e`. Add `apps/admin/playwright.config.ts` that starts both apps (public 3200, admin 3201, `SITE_URL=http://localhost:3200`, `BETTER_AUTH_URL=http://localhost:3201`, shared secrets). Verify: `pnpm --filter @portfolio/admin e2e` passes, covering sign-in, verify, the not-owner 404 and existing admin flows.
- [x] 4.4 Update `.dependency-cruiser.cjs` (`owner-minted-by-guard-only` → `apps/admin/src/server/guard.ts`, new `apps-dont-cross` rule) and the root `deps:check` script (add `apps/admin/src`). Verify: `pnpm deps:check` passes, and a temporary import from `apps/admin` into `apps/web` makes it fail (then remove it).

## 5. Public app: remove admin, add refresh, theme from code

- [x] 5.1 Remove the admin half of `apps/web/src/proxy.ts`, delete `server/host-rule.ts` and its test (`test/host-rule.test.ts`), and return the plain noindex 404 for `/admin*` and `/api/auth*` before the i18n proxy runs. Drop `serverActions.bodySizeLimit` and the `/admin` CSP exclusion from `next.config.ts`. Verify: an e2e check in `apps/web` gets 404 with no redirect for `/admin`, `/admin/articles` and `/api/auth/session`.
- [x] 5.2 Add `apps/web/src/app/api/revalidate/route.ts` per design D3 (Bearer secret, constant-time compare, 1–50 tags of ≤128 chars, `revalidateTag(tag, { expire: 0 })`, 204/400/401/405, `no-store`). Also change `NextCacheInvalidator`'s fallback from `"max"` to `{ expire: 0 }`. Verify: Vitest route tests cover 204, 400 (empty, oversized, non-string), 401 (missing, wrong) and 405, and assert that no invalidation runs on rejects.
- [x] 5.3 Choose the public theme in code per design D4: `ACTIVE_THEME` in `apps/web/src/themes/active.ts`, `server/public.ts` stops reading `site.theme`, and the registry comment is updated. Verify: a Vitest test shows a `site.theme` value other than the code's still renders the code's theme, and an unregistered name falls back to "default".
- [x] 5.4 Remove theme controls from the admin per design D4: the "UI theme" and "Colour scheme default" sections in Settings, the `/admin/preview` page and any preview route. Remove `PREVIEW_SECRET` and the preview-link helper from `@portfolio/server`. Verify: `grep -rn "themes/\|preview" apps/admin/src` finds no theme or preview code, and an admin e2e check sees no theme section in Settings and a 404 for `/admin/preview`.

## 6. Cross-app refresh

- [x] 6.1 Add `HttpCacheInvalidator` in `apps/admin/src/server/cache.ts` (dedupe, 5 s timeout, one retry, `CacheRefreshFailed` carrying the tags) and inject it into the admin container. Verify: Vitest unit tests with a stubbed `fetch` cover success, success on retry (no error), and final failure (typed error with tags).
- [x] 6.2 Collect refresh failures in the admin's `toResult` wrapper (`server/admin/result.ts`) after the write: write an audit entry (`cache.refresh_failed`, tags) and return a warning that `lib/notify` shows as a toast. Verify: a Vitest test of the wrapper shows the save result kept, the audit entry written and the warning returned. An e2e check with the public server stopped shows the warning toast after a save.
- [x] 6.3 End-to-end refresh check in `apps/admin/e2e`: edit a published article's title and flip a page flag in the admin, then load the public pages on port 3200. Verify: both changes show on the first public request after the save.
- [x] 6.4 Audit env usage per app against design D7 (grep each key's readers) and fix the table if the code disagrees. Verify: both apps build with `NODE_ENV=production` using only their own key set, given dummy values.

## 7. Delivery and docs

- [x] 7.1 Update `.github/workflows/ci.yml`: an e2e matrix over `@portfolio/web` and `@portfolio/admin` (Chromium install, artifacts per app). Update `.github/rulesets/main.json` if required check names change. Verify: CI on the PR shows both e2e jobs green.
- [x] 7.2 Update `.github/workflows/deploy.yml` per design D9: one migration, deploy public (`VERCEL_PROJECT_ID`), then admin (`VERCEL_ADMIN_PROJECT_ID`) with `--archive=tgz`, then smoke tests (public `/` 200 and `/admin` 404; admin host `/` → `/admin`, `/admin` → `/admin/sign-in`). The admin smoke tests use a new `ADMIN_URL` variable and are skipped when it isn't set. Verify: `actionlint` (or a dry read-through if not installed) is clean, and the step logic handles a missing `VERCEL_ADMIN_PROJECT_ID` with a clear error.
- [x] 7.3 Update the root `README.md` (two apps, ports), `.env.example` (new keys, `ADMIN_HOST` removed), `docs/runbooks/ci-cd.md` (secrets and variables per project) and `docs/runbooks/cutover.md` (Migration Plan steps 2–5 and rollback, replacing the `ADMIN_HOST` instructions). Verify: following the README, `pnpm dev` starts public on 3000 and admin on 3001, and an image uploaded locally in the admin loads on the public page that uses it.

## 8. Integration checks

- [x] 8.1 Run `pnpm typecheck && pnpm lint && pnpm test && pnpm deps:check && pnpm build` at the root, plus both e2e suites. Verify: all green, and `pnpm --filter @portfolio/admin build` succeeds alone (no public build needed).
- [x] 8.2 Side-by-side visual pass of the admin before and after (dashboard, an entity list, an entity form, articles editor, media, security, sign-in, verify) in light and dark. Verify: layouts and behaviour are unchanged and only colours and font differ, with screenshots attached to the PR. (Done 2026-12-18: 16 screens per side (dashboard, social-links list and form, articles editor, media, security, sign-in, verify; light and dark), the pre-split build (0d04693) against the split admin. Every pair has the same page size and the same layout and controls; only the font (monospace stack to Space Grotesk) and colours (teal accent to the preset palette) differ. Screenshots are kept locally; PR #29 is already merged.)

## Workflow follow-up

- Owner (runbook `cutover.md`): before merging, create the admin Vercel project and set its env and secrets (the merge starts the deploy of both projects); after merging, approve that deploy and move `admin.sabbirhossain.dev` in the same sitting. Verify sign-in and refresh in production, then remove `ADMIN_HOST` and admin-only env from the public project.
- Archive `split-admin-app` once production is verified, then start `adopt-brand-theme-and-typography` (its task 0.1 checks this change landed).
