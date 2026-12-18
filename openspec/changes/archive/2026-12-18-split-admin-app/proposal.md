# Proposal

## Why

The admin panel lives inside `apps/web` next to the public site. Production already serves it on its own host (`admin.sabbirhossain.dev`), but it is the same build, the same deployment, the same root stylesheet and the same page shell, so the admin inherits the public theme. The public site is about to get a new brand theme (`adopt-brand-theme-and-typography`) that is not meant for the admin. Separating the admin into its own app first means that change only touches the public site, and the admin can be built, deployed and styled on its own.

## What Changes

- New Next.js app `apps/admin` in the monorepo that owns everything under `/admin` today: pages, admin components, admin server actions, sign-in and second-factor flows, the Better Auth route, the owner guard and the strict admin CSP.
- `apps/web` keeps only the public site. Its admin routes, admin components, auth route and admin-only proxy logic are removed.
- Admin URLs stay the same (`https://admin.sabbirhossain.dev/admin/...`), as do the GitHub OAuth callback and passkeys, because the admin keeps its host.
- **BREAKING (deployment):** the admin deploys as a second Vercel project. The `admin.sabbirhossain.dev` domain moves from the public project to the admin project. The deploy workflow builds and deploys both after one approval and one migration.
- Admin edits refresh the public site across the app boundary: the admin calls a new secret-protected revalidation endpoint on the public app instead of invalidating an in-process cache.
- **BREAKING (admin):** theme controls leave the admin. The "UI theme" and "Colour scheme default" settings and the theme preview are removed. The public site picks its active theme in its own code instead of from the `site.theme` setting. (The colour scheme setting was never read by the public site.)
- The admin gets its own page shell, stylesheet and look: the theme and font parts of shadcn preset `b7DMt9OZ0` (mist base, green theme, mist charts, Space Grotesk) plus the shadcn pointer-cursor rule for buttons. It keeps the shared `radix-nova` components from `packages/ui` and lucide icons. It no longer loads anything from `@portfolio/ui-theme-default`.
- The composition root and environment schema shared by both apps move into a workspace package, so there is still one place that picks adapters.
- Local development runs two servers: public on port 3000, admin on 3001.
- Out of scope: any change to admin features or screens beyond the new look; moving the cron routes (they stay in the public app); the public brand theme itself (that's `adopt-brand-theme-and-typography`, which lands after this).

## Capabilities

### New Capabilities

- `admin-app`: where and how the admin is served: its own app and deployment, its host and URLs, the owner and second-factor gate, and what the public host answers for admin paths.
- `admin-appearance`: the admin's look, independent of the public theme: preset palette, font, pointer cursor, light and dark schemes.
- `content-cache-refresh`: how a change saved in the admin reaches the cached public pages across apps, how the refresh endpoint is protected, and what happens when a refresh fails.
- `public-theme-selection`: the public site chooses its theme in code, and the admin has no theme controls.

### Modified Capabilities

<!-- None: the project has no existing specs. -->

## Impact

- New: `apps/admin` (Next.js 16, `@portfolio/admin`), its `components.json`, `globals.css`, proxy, Playwright config and e2e specs.
- New workspace package for the shared composition root and env (`packages/server`, `@portfolio/server`), consumed by both apps.
- `apps/web`: remove `src/app/admin`, `src/app/api/auth`, `src/components/admin`, `src/server/admin`, `src/server/{auth,guard,owner-check,verify-url}.ts`, `src/lib/{notify,uploads}.ts`, the admin half of `src/proxy.ts` and `src/server/host-rule.ts`. Add `/api/revalidate`. The active theme comes from code (`src/themes/active.ts`), not the `site.theme` setting. Update `next.config.ts` (CSP, upload body limit).
- `.dependency-cruiser.cjs` and the `deps:check` script: cover `apps/admin`, move the guard rule, forbid imports between the two apps.
- CI and deploy: `.github/workflows/ci.yml` (admin e2e job), `deploy.yml` (second Vercel project, admin smoke test). New secrets and variables: `VERCEL_ADMIN_PROJECT_ID`, `REVALIDATE_SECRET`.
- Runbooks: `docs/runbooks/ci-cd.md`, `docs/runbooks/cutover.md` (domain move, env per project).
- Manual steps for the owner: create the admin Vercel project, set its env vars, move the domain.
- `packages/contracts`: `ActionResult`'s success variant gains an optional `warning` (additive), used to tell the owner a save worked but the public site didn't refresh.
- No database schema change. The `site.theme` and `theme.default` settings stay in the SDK and database but are no longer read or edited. No change to `packages/ui` components.
