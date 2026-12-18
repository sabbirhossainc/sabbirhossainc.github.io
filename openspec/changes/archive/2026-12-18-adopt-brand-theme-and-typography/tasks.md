# Tasks

Work on a feature branch off `main` (`feat/brand-theme-typography`), created after `split-admin-app` is merged. Ask before every commit.

## 0. Precondition

- [x] 0.1 Confirm `split-admin-app` is merged and `apps/web` contains no admin routes or admin-only code, and that the admin app does not import `@portfolio/ui-theme-default/theme.css`. Re-check the file paths named in design.md against the post-split tree. Verify: `apps/web/src/app/admin` does not exist, `grep -rln "admin" apps/web/src/app` finds no admin pages, and `grep -rn "ui-theme-default/theme.css" apps/admin` returns nothing.

## 1. Colour tokens

- [x] 1.1 In `packages/ui-theme-default/src/theme.css`, replace every `:root` (light) and `.dark` value with the design.md D1 table (background through `sidebar-*`, plus `--highlight`), and update the header comment (teal/v1 wording → brand palette). Verify: `grep -i "#0b6b63\|#34d1b8\|#0b1212" packages/ui-theme-default/src/theme.css` returns nothing and `pnpm --filter @portfolio/ui-theme-default typecheck` passes.
- [x] 1.2 Add the brand extension tokens (`--brand-from`, `--brand-to`, `--brand-glow`, `--surface-glass`, `--surface-elevated`, `--surface-hover`, `--brand-gradient`) to `:root` and `.dark` in `theme.css` with the D2 values. Verify: in a dev server, `getComputedStyle(document.documentElement).getPropertyValue('--brand-to')` reads `#ff9248` in both schemes.
- [x] 1.3 Expose them in `apps/web/src/app/globals.css` `@theme inline` as `--color-brand-from`, `--color-brand-to`, `--color-brand-glow`, `--color-surface-glass`, `--color-surface-elevated`, `--color-surface-hover`, and add the `bg-brand-gradient` and `text-brand-gradient` `@utility` rules to `theme.css` (text variant with a solid `--brand-from` fallback). Verify: `pnpm --filter @portfolio/web build` succeeds and a temporary `text-brand-gradient` element renders the red→orange gradient (remove it afterwards).
- [x] 1.4 Make the glass card and backdrop rules in `theme.css` scheme-aware per D6: light washes use `--brand-from`/`--brand-to`/`--brand-glow` and the fill uses `--surface-glass`; add `.dark .glass-card` and a dark `.site-backdrop` built from `--brand-glow`. Verify: home, `/growth` and `/contact` show tinted glass cards in both schemes with no hard edges or opaque fills.

## 2. Token-bypassing colours

- [x] 2.1 Set `background_color` and `theme_color` to `#070707` in `apps/web/src/app/manifest.ts`. Verify: add an assertion to an existing e2e spec that `GET /manifest.webmanifest` returns both as `#070707`, and it passes.
- [x] 2.2 Change the `FlickeringGrid` colour in `packages/ui-theme-default/src/pages/coming-soon.tsx` to `#ff3333`, with a comment that canvas can't read CSS variables and the value mirrors `--brand-from`. Verify: a flagged "coming soon" page shows a red grid.
- [x] 2.3 Pass `gradientFrom="var(--brand-from)"`, `gradientTo="var(--brand-to)"` and `gradientColor="var(--brand-glow)"` at the `MagicCard` call sites in `sections/project-card.tsx` and `pages/growth.tsx`, without editing `packages/ui/src/components/magic-card.tsx`. Verify: hovering a project card shows a red→orange border glow in both schemes, and `git diff --stat packages/ui` is empty.
- [x] 2.4 Grep the theme and `apps/web` for remaining hard-coded palette colours (`#0b6b63`, teal/amber Tailwind classes, `text-[#…]`) and move any found onto tokens. Brand-specific social icon colours in `social-icon.tsx` stay. Verify: the grep in this task returns only `social-icon.tsx` and vendored `packages/ui` files.

## 3. Default colour scheme

- [x] 3.1 In `apps/web/src/components/providers/theme-provider.tsx`, set `defaultTheme="dark"` (keep `enableSystem`) and update the D31 comment. Verify: in a fresh browser profile with a light OS preference, `/` loads with `<html class="dark">`.
- [x] 3.2 Update `apps/web/e2e/shell.spec.ts`: with `colorScheme: "light"` the page starts with `.dark`, "Switch to light theme" removes it, and the choice survives a reload. Verify: `pnpm --filter @portfolio/web e2e -- shell.spec.ts` passes.
- [x] 3.3 Update `apps/web/e2e/quality.spec.ts` so each axe run selects its scheme with `page.addInitScript(() => localStorage.setItem("theme", "<scheme>"))` instead of relying on OS emulation. Verify: `pnpm --filter @portfolio/web e2e -- quality.spec.ts` passes with no colour-contrast violations in either scheme. Fix any token that fails by adjusting its value in `theme.css` and recording the change in design.md D1.

## 4. Typography

- [x] 4.1 In `packages/ui-theme-default/src/fonts.ts`, add `Space_Grotesk` (`subsets: ["latin", "latin-ext"]`, `display: "swap"`, `variable: "--font-space-grotesk"`), rename JetBrains Mono's variable to `--font-jetbrains-mono`, leave Noto Sans Bengali as is, do not add Inter, and rewrite the D18 doc comment to the new roles. Check the installed Next.js font docs under `node_modules/next/dist/docs/` first (see `apps/web/AGENTS.md`). Verify: `pnpm --filter @portfolio/ui-theme-default typecheck` passes.
- [x] 4.2 Add `spaceGrotesk.variable` to the `<html>` class list in `apps/web/src/components/providers/document.tsx`. Verify: the rendered `<html>` defines `--font-space-grotesk` and `--font-jetbrains-mono`.
- [x] 4.3 In `globals.css` `@theme inline`, set `--font-heading`, `--font-sans` and `--font-mono` to the D4 stacks (`--font-mono` no longer aliases `--font-sans`) and update the D18 comment. Verify: on `/`, a paragraph's computed `font-family` begins with Space Grotesk and contains no monospace family. (Revised: `--font-sans` was first the native OS stack, then set to the heading stack by user decision, see D4.)
- [x] 4.4 In the `globals.css` base layer, add `letter-spacing: -0.02em` to `h1, h2, h3`, add the `code, pre, kbd, samp, .font-mono` rule (mono stack plus `tabular-nums`), and change body metrics to `1rem / 1.65`. In `theme.css`, set `.prose-body` line-height to `1.75` and fix the SF Mono comment. Verify: on a Bangla page, headings still compute `letter-spacing: 0` and use Noto Sans Bengali.
- [x] 4.5 Mirror the font stacks (plain family names) and the new `--color-brand-*` / `--color-surface-*` mappings in `packages/ui-theme-default/.ladle/stories.css`. Verify: `pnpm --filter @portfolio/ui-theme-default stories:build` succeeds and the stories show Space Grotesk headings.
- [x] 4.6 Add e2e assertions (new `apps/web/e2e/theme.spec.ts`): dark background `rgb(7, 7, 7)`, body text `rgb(245, 245, 245)`, `h1` font stack contains Space Grotesk and `Inter` with `-0.02em` tracking, body, link and button font stack begins with Space Grotesk and is not monospace, `code` stack contains JetBrains Mono with `tabular-nums`, no request to `fonts.googleapis.com`/`fonts.gstatic.com`, and no font file whose name contains `Inter`. Verify: `pnpm --filter @portfolio/web e2e -- theme.spec.ts` passes.

## 5. Integration checks

- [x] 5.1 Audit destructive and error states on the public site (contact form validation and send errors) for a visible label or icon beside the red. Verify: every `variant="destructive"` / `text-destructive` use found by grep carries text or an icon, and any that didn't is fixed.
- [x] 5.2 Visual pass in both schemes across home, about, projects, a project page, an article, contact, search, the command menu and the mobile dock. Verify: no unreadable text, invisible borders, or leftover teal, with screenshots attached to the PR. (Done 2026-12-18: 22 screenshots, dark and light, desktop pages plus command menu, mobile home and project with the dock; a temporary seeded article was used for the article page. An automated pass found no teal and no low-contrast brand text; the only flags were two Shiki syntax colours in code blocks (github-dark comment 3.05:1, github-light parameter 3.49:1), which this change does not touch. Screenshots are kept locally, to attach when this change's PR is opened.)
- [x] 5.3 Run `pnpm typecheck && pnpm lint && pnpm test && pnpm e2e` and a Lighthouse run compared with `docs/baseline` and the `lighthouserc.json` budgets. Verify: everything passes and CLS/LCP stay within budget with the Space Grotesk download. (Done 2026-12-18: typecheck, lint and all unit tests pass; web e2e 63/64 then the one failure, a navigation timeout in pages.spec under the parallel run, passed 3/3 alone; admin e2e 25/25. Root `pnpm e2e` cannot run both suites at once locally (both build the public app), so they were run one after the other as CI does. Lighthouse, mobile, 3 runs: accessibility, best practices and SEO 100 and CLS ≤ 0.013 on every page, performance 0.78–0.85, all above v1's mobile baseline; LCP 4.1–4.4 s except /contact at 5.22 s against the 5.0 s budget. /contact measured 5.21 s on the pre-change build on the same machine, so the miss predates this change and Space Grotesk does not move it; / rose about 0.14 s.)

## Workflow follow-up

- Open a PR into `main` after the user approves the commit.
- Archive the change after the PR is merged, then verify the archived specs under `openspec/specs/`.
