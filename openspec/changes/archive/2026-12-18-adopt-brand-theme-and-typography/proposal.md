# Proposal

## Why

The site still wears the v1-derived teal palette and reads entirely in a monospace face. A new visual identity has been defined in `docs/theme.md`, `docs/font.css` and `docs/font.md`: an ultra-dark monochrome canvas, off-white text, a red-to-orange brand gradient, Space Grotesk headings and JetBrains Mono accents. It should land through the existing shadcn/ui token system rather than beside it, so every shadcn and Magic UI component on the public site picks it up without per-component restyling.

## What Changes

- **Depends on `split-admin-app`.** This change lands after the admin panel has moved to its own app, so `apps/web` serves only the public site.
- Replace the default theme's colour tokens with the `docs/theme.md` palette, mapped onto shadcn/ui's semantic variables (`--background`, `--foreground`, `--card`, `--primary`, `--muted`, `--border`, `--ring`, `--chart-*`, `--sidebar-*`, …) in `:root` and `.dark`.
- The `docs/theme.md` palette becomes the **dark** scheme. A matching **light** scheme is derived from it (same neutrals inverted, same red→orange accent, darkened where needed for contrast) so the theme toggle keeps working.
- **BREAKING (visual):** dark becomes the default colour scheme for a first visit with no saved choice. Today the site follows the OS setting. A choice made with the toggle is still remembered.
- Add brand tokens the shadcn set has no slot for, the shadcn way (defined in `:root`/`.dark`, exposed through `@theme inline`): brand gradient endpoints and gradient, accent glow, warm glass surface, hover surface.
- **BREAKING (visual):** replace the all-monospace typography (earlier decision D18) with the `docs/font.md` roles: Space Grotesk for headings and body text, JetBrains Mono for code, tags, step numbers, badges and tabular figures. Inter stays in the heading stack by name only; it is not downloaded.
- Heading tracking `-0.02em`, tabular numerals on monospace text, as in `docs/font.css`.
- Retune hard-coded theme colours that bypass tokens (web manifest colours, the coming-soon grid colour, Magic Card glow colours passed from the theme) to the new palette, and restyle the glass cards and page backdrop for both schemes.
- Out of scope: the admin app, which keeps its own look; the WordPress preset tokens, CookieAdmin and intl-tel-input tokens listed in `docs/theme.md` (they belong to the source site's plugins and have no counterpart here); Bangla typography (Noto Sans Bengali stays as is); layout and component structure.

## Capabilities

### New Capabilities

- `design-tokens`: the colour token contract of the public site: shadcn/ui semantic tokens, brand extension tokens, the light and dark schemes, the default scheme, and contrast guarantees.
- `typography`: font families and their roles (heading, body, monospace, Bangla), how they are loaded, and the type rules applied globally.

### Modified Capabilities

<!-- None: the project has no existing specs. -->

## Impact

- `packages/ui-theme-default/src/theme.css`: token values, new brand tokens, glass card and backdrop rules, prose styles.
- `packages/ui-theme-default/src/fonts.ts`: add Space Grotesk via `next/font/google`, keep JetBrains Mono and Noto Sans Bengali.
- `apps/web/src/app/globals.css`: `@theme inline` font stacks and brand colour mappings, base heading and body rules.
- `apps/web/src/components/providers/document.tsx` (font variables) and `theme-provider.tsx` (default scheme).
- `apps/web/src/app/manifest.ts`, `packages/ui-theme-default/src/pages/coming-soon.tsx`, Magic Card call sites in the theme.
- `packages/ui-theme-default/.ladle/stories.css`: mirror the new font stacks and tokens for stories.
- Tests: `apps/web/e2e/shell.spec.ts` (toggle starts from dark) and `apps/web/e2e/quality.spec.ts` (axe runs per scheme must select the scheme explicitly instead of via OS emulation).
- One new webfont download (Space Grotesk); no new npm dependencies. shadcn/ui and Magic UI components in `packages/ui` are not edited.
