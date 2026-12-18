# Tasks

## 1. Branch

- [x] 1.1 Ask the user where to branch from (the working tree holds uncommitted `feat/site-grid-backdrop` work, none of it in `site-header.tsx`), then create `feat/header-logo-monogram`; verify with `git branch --show-current`.

## 2. Monogram component

- [x] 2.1 Create `packages/ui-theme-default/src/primitives/brand-logo.tsx`: a `BrandLogo` component drawing the emblem from named geometry constants (design D4): accent lines computed from the ring radius, track offset, angle and length and drawn before the rings; outer and inner rings; `Sh` as `<text>` with `fill="currentColor"`, weight 700 and the inline Space Grotesk family (D3); no background shape. Accept `className` and pass it to the `<svg>`. Verify `pnpm --filter @portfolio/ui-theme-default typecheck` passes.
- [x] 2.2 Add the user-space horizontal `<linearGradient>` spanning the emblem's left and right extents, with stops styled `var(--brand-from)` and `var(--brand-to)` and an id from `useId()` with unsafe characters stripped (D2); point every ring and line stroke at it. Verify no hex colour literal appears in the file (`grep -n "#[0-9a-fA-F]\{3,6\}" brand-logo.tsx` finds only the `url(#…)` reference).
- [x] 2.3 Crop the viewBox to the emblem bounds plus half a stroke, set intrinsic `width`/`height`, and mark the `<svg>` `aria-hidden="true"` and `focusable="false"` (D4, D5). Verify in the browser's element inspector that no accent line has a point inside the outer ring and the mark fills its box with no empty margin.
- [x] 2.4 Add a Ladle story (`packages/ui-theme-default/src/stories/brand-logo.stories.tsx`) showing the mark at header size and large, on a dark and a light surface. Verify with `pnpm --filter @portfolio/ui-theme-default stories` that the gradient runs red (left) to orange (right) and the letters follow each surface's foreground.

## 3. Header integration

- [x] 3.1 In `packages/ui-theme-default/src/layout/site-header.tsx`, replace the "Sh" text and round ring with `<BrandLogo className="h-8 w-auto" />` inside the existing `Link`; keep `href` and `aria-label`, restyle the link to `inline-flex shrink-0 items-center rounded-md text-foreground` with the existing focus-visible ring, and add the hover glow (D5). Verify with `pnpm dev:web` that the mark shows on `/` and `/bn` in both schemes.
- [x] 3.2 Check legibility and fit: at DPR 1 and DPR 2, the two rings show a visible gap and the letters clear the inner ring; at 320px and 375px wide the header doesn't overflow or wrap. If it crowds, shrink the mark and re-check. Verify by screenshots of the header at those sizes.
- [x] 3.3 Extend `apps/web/e2e/shell.spec.ts`: the banner's home link (name `SH, {site name}, home`) is visible and links to `/`, contains an `svg` with `aria-hidden="true"`, its gradient stops compute to `rgb(255, 51, 51)` and `rgb(255, 146, 72)`, its `Sh` text computes to `rgb(245, 245, 245)` in dark and the light foreground after toggling, and every accent line's endpoints lie at or beyond the outer ring radius from the centre. Verify `pnpm e2e:web` passes, including the existing axe checks in `quality.spec.ts` for both schemes.

## 4. Integration checks

- [x] 4.1 Run `pnpm lint:web`, `pnpm typecheck`, `pnpm deps:check:web` and `pnpm format:check`, and verify all pass.
- [x] 4.2 Run `openspec validate replace-header-logo-with-monogram --strict` and verify it passes.

## Workflow follow-up

- Ask the user before committing; then open a PR into `main`.
- Archive the change after the PR merges.
- Possible follow-up change: derive the favicon, PWA icons and OG image from this mark.
