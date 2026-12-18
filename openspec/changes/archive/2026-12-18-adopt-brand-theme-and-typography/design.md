# Design

## Context

**Precondition:** this design assumes `split-admin-app` has landed. `apps/web` then holds only the public site, and its `Document`, `globals.css` and `ThemeProvider` serve public pages only. The admin app has its own stylesheet and page shell, so nothing here reaches it. Paths and file roles below describe `apps/web` as it will be after the split; anything the split moves or renames is re-checked in task 0.1.

See proposal.md (Why). The current setup already follows the shadcn/ui pattern, so this is a token swap, not a restructure:

- `packages/ui-theme-default/src/theme.css` holds the raw values (`:root` light, `.dark` dark) for every shadcn semantic variable plus the project's `--highlight` and `--section-gap`. Components read only these variables (decision D62).
- `apps/web/src/app/globals.css` imports `tailwindcss`, `tw-animate-css`, `shadcn/tailwind.css` and the theme CSS, maps variables to Tailwind with `@theme inline` (`--color-*`, `--radius-*`, `--font-*`), and sets base rules. `components.json` is `radix-nova`, `baseColor: neutral`, `cssVariables: true`.
- `packages/ui-theme-default/src/fonts.ts` loads JetBrains Mono and Noto Sans Bengali through `next/font/google`. `Document` puts their CSS variables on `<html>`. Today `--font-sans`, `--font-mono` and `--font-heading` are all monospace (D18).
- `next-themes` toggles the `.dark` class (`attribute="class"`, `defaultTheme="system"`, D31). `@custom-variant dark` keys off that class.
- A few colours bypass tokens: `manifest.ts` (`#fbfcfc`, `#0b6b63`), the coming-soon `FlickeringGrid` (`#0b6b63`, a canvas colour, so it cannot take a CSS variable), and Magic Card's default gradient and glow props (purple and pink, defined inside the vendored component).
- `glass-card` and `site-backdrop` styles in `theme.css` apply in light mode only. In dark mode the backdrop is hidden.
- e2e: `shell.spec.ts` assumes the OS preference picks the starting scheme. `quality.spec.ts` runs axe per scheme via `colorScheme` emulation.

## Goals / Non-Goals

**Goals:**

- Land the new palette and type roles by changing values in the two existing token locations (`theme.css`, `globals.css` `@theme inline`) and the font loader, following shadcn's "define in `:root`/`.dark`, expose via `@theme inline`" rule for anything new.
- Keep `packages/ui` (shadcn/ui and Magic UI sources) untouched, so `shadcn add` and registry updates stay clean.

**Non-Goals:**

- No new theme package or theme switcher. The default theme is restyled in place.
- No component markup restyle beyond replacing token-bypassing colours. Sections that would look better with the gradient (for example a gradient hero word) are follow-ups.
- No change to `components.json` (`baseColor` only matters when the CLI initialises a theme, and the tokens are hand-owned).

## Decisions

### D1. Map `docs/theme.md` onto shadcn's semantic slots

The source palette has short names (`--bg`, `--card`, `--bd`, `--tx`, `--tx2`, `--g`). They are not introduced as variables. Each value fills the shadcn slot with the same role, so every component already speaking shadcn picks it up. Values not in the source (for example a muted surface between card and border) are derived from the neutral ramp and marked as derived.

| shadcn token               | Dark (from theme.md)                                          | Light (derived)                                       | Note                                                                                        |
| :------------------------- | :------------------------------------------------------------ | :---------------------------------------------------- | :------------------------------------------------------------------------------------------ |
| `background`               | `#070707` (`--bg`)                                            | `#fafafa`                                             |                                                                                             |
| `foreground`               | `#f5f5f5` (`--tx`)                                            | `#0a0a0a`                                             |                                                                                             |
| `card`, `popover`          | `#121212` (`--card`)                                          | `#ffffff`                                             |                                                                                             |
| `card-/popover-foreground` | `#f5f5f5`                                                     | `#0a0a0a`                                             |                                                                                             |
| `primary`                  | `#ff3333`                                                     | `#d42020`                                             | Light darkened: `#ff3333` on white is 3.6:1                                                 |
| `primary-foreground`       | `#070707`                                                     | `#ffffff`                                             | White on `#ff3333` is 3.6:1; near-black is 5.5:1                                            |
| `secondary`                | `#1f1f1f` (derived)                                           | `#f0f0f0`                                             |                                                                                             |
| `secondary-foreground`     | `#f5f5f5`                                                     | `#0a0a0a`                                             |                                                                                             |
| `muted`                    | `#1a1a1a` (derived)                                           | `#f0f0f0`                                             | Distinct from card so muted fills show on cards                                             |
| `muted-foreground`         | `#a3a3a3` (`--tx2`)                                           | `#525252`                                             | 6.9:1 on dark muted, 6.9:1 on light muted                                                   |
| `accent`                   | `#25150d`                                                     | `#fff1ea`                                             | Accent glow `rgba(255,120,60,.12)` flattened over the background: opaque, as shadcn expects |
| `accent-foreground`        | `#f5f5f5`                                                     | `#0a0a0a`                                             |                                                                                             |
| `destructive`              | `#f97066` (kept)                                              | `#b42318` (kept)                                      | See risks                                                                                   |
| `border`, `input`          | `#252525` (`--bd`)                                            | `#e5e5e5`                                             |                                                                                             |
| `ring`                     | `#ff9248`                                                     | `#d42020`                                             | Focus ring needs 3:1; orange on white is 2.1:1, so light uses primary                       |
| `highlight` (project)      | `#ff9248`                                                     | `#ff9248`                                             | Marks and borders only, never text (unchanged rule)                                         |
| `chart-1..5`               | `#ff3333`, `#ff9248`, `#cfcfcf`, `#6b7280`, `#ffc28f`         | `#d42020`, `#e8681a`, `#525252`, `#6b7280`, `#f5b48a` | Brand pair first, then neutrals                                                             |
| `sidebar`                  | `#080808` (recessed)                                          | `#f5f5f5`                                             |                                                                                             |
| `sidebar-*`                | follow the rows above (`primary`, `accent`, `border`, `ring`) | same                                                  |                                                                                             |

Hex is kept rather than converting to OKLCH: the existing file is hex, the source spec is hex, and both work with `color-mix(in oklab, …)` which `theme.css` already uses. `--radius` stays `0.5rem`.

_Alternative considered:_ keep the source names (`--bg`, `--tx`…) as aliases next to the shadcn ones. Rejected: two names for one value invites components to bypass the shadcn slots.

### D2. Brand extension tokens, the shadcn way

Defined in `:root` and `.dark` in `theme.css`, exposed in `globals.css` `@theme inline`, exactly like shadcn's documented `--warning` example:

- `--brand-from: #ff3333`, `--brand-to: #ff9248` → `--color-brand-from`, `--color-brand-to` (gives `from-brand-from to-brand-to`, `text-brand-to`, …). Same in both schemes; decorative use only.
- `--brand-glow`: `rgba(255,120,60,.12)` dark, `rgba(212,32,32,.08)` light → `--color-brand-glow`.
- `--surface-glass`: `rgba(255,229,222,.035)` dark, `rgb(255 255 255 / .4)` light → `--color-surface-glass`.
- `--surface-elevated`: `rgba(255,255,255,.03)` dark, `rgba(0,0,0,.02)` light → `--color-surface-elevated`.
- `--surface-hover`: `rgba(255,255,255,.04)` dark, `rgba(0,0,0,.04)` light → `--color-surface-hover`.
- `--brand-gradient: linear-gradient(90deg, var(--brand-from), var(--brand-to))`, a value, not a colour. Exposed as two `@utility` rules in `theme.css`: `bg-brand-gradient` and `text-brand-gradient` (gradient clipped to text with a solid `--brand-from` fallback colour).

_Alternative considered:_ put the gradient in a Tailwind `--background-image-*` theme key. Rejected: not a stable v4 namespace, and the text variant needs `background-clip` anyway.

### D3. Dark by default, both schemes kept

`ThemeProvider` changes `defaultTheme` from `"system"` to `"dark"`. `enableSystem` stays, so nothing breaks for anyone holding a stored `"system"` value. Visitors who already saved a choice keep it (`localStorage.theme`). The D31 comment is updated to point at this change. The toggle and its labels are unchanged.

_Alternative considered:_ force dark and remove the toggle. Rejected by the user in favour of keeping the light scheme.

### D4. Fonts: Space Grotesk headings and body, JetBrains Mono accents

- `fonts.ts` adds `Space_Grotesk` (`subsets: ["latin", "latin-ext"]`, `display: "swap"`, `variable: "--font-space-grotesk"`). It is a variable font, so no weight list. JetBrains Mono's variable is renamed `--font-jetbrains` → `--font-jetbrains-mono` to match `docs/font.css`. Noto Sans Bengali is unchanged. Inter is **not** loaded. It stays in the heading stack by name, so it is used only if installed locally. `next/font` already generates a metric-matched fallback for Space Grotesk.
- `Document` adds the Space Grotesk variable to `<html>`.
- `globals.css` `@theme inline`:
  - `--font-heading: var(--font-space-grotesk), "Inter", system-ui, sans-serif, var(--font-noto-bengali)`. This is shadcn's own name for the role (registry themes set `font-heading`), so `docs/font.css`'s `--font-display` / `.font-display` map to `--font-heading` / `font-heading` rather than adding a second name.
  - `--font-sans`: the same stack as `--font-heading`. The first cut used the native OS stack (`-apple-system` … `Arial`) as `docs/font.md` describes, but on Windows that renders body text, links and buttons in Segoe UI, which read as a stray face beside Space Grotesk headings. The user chose one face for all non-technical text. No extra download: Space Grotesk is already loaded and preloaded for headings.
  - `--font-mono: var(--font-jetbrains-mono), ui-monospace, monospace` (no longer an alias of `--font-sans`)
- Base layer: `h1, h2, h3` keep `font-family: var(--font-heading)` and gain `letter-spacing: -0.02em`. New rule `code, pre, kbd, samp, .font-mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }`. The existing `:lang(bn)` rule already wins on specificity (pseudo-class over type selector), so Bangla keeps `letter-spacing: 0` and its own face.
- Body metrics: `15.5px / 1.68` was tuned for a monospace face, which runs wide. A proportional face at that size reads small, so it moves to `1rem / 1.65`, and `.prose-body` from `1.8` to `1.75`. Comments that mention SF Mono are updated.
- The theme had no `font-mono` uses left, so technical text is marked explicitly: the base rule also matches `[data-slot="badge"]` (every shadcn `Badge`, without editing the vendored component), and `font-mono` goes on date and meta lines, the hero stack line, the archive's year column, lesson numbers and the nav "preview" tag. Skill badges drop their `font-heading` and the search `kbd` drops its `font-sans`. On Bangla pages the same elements add `var(--font-noto-bengali)` after the mono stack, so Bengali glyphs in them render in Noto Sans Bengali.

_Alternative considered:_ ship Inter as `docs/font.md` shows. Rejected by the user: a third webfont for a fallback that the generated metric fallback already covers.

### D5. Token-bypassing colours

- `manifest.ts`: `background_color` and `theme_color` → `#070707`.
- `coming-soon.tsx`: `FlickeringGrid color` → `#ff3333`. A canvas cannot read CSS variables, so a literal is unavoidable; it gets a comment naming `--brand-from` as its source.
- Magic Card: the vendored defaults stay. The theme's call sites (`project-card.tsx`, `growth.tsx`) pass `gradientFrom`/`gradientTo` (and `gradientColor` for the spotlight) set to the brand tokens via `var(--brand-from)` / `var(--brand-to)` / `var(--brand-glow)`, which it uses in CSS gradients, so variables work. This is the shadcn rule: customise at the call site, don't fork the registry component.

### D6. Glass cards and backdrop in both schemes

The light-only rules in `theme.css` become scheme-aware:

- Light keeps the frosted pane but takes its fill from `--surface-glass` and tints the backdrop washes red/orange (`--brand-from`, `--brand-to`) instead of teal and amber.
- Dark gains `.dark .glass-card { background: var(--surface-glass); border-color: var(--border); }` with the Magic Card spot coloured by `--brand-glow`, and a dark `.site-backdrop` made of one or two low-opacity `--brand-glow` radial washes on `#070707`. It stays subtle enough that text contrast on cards is unaffected.

### D7. Ladle stories mirror the app

`.ladle/stories.css` duplicates the `@theme inline` font and colour mappings for the stories build. It gets the same font stacks (with plain family names, since `next/font` variables don't exist there) and the new `--color-brand-*` / `--color-surface-*` mappings.

### D8. Tests follow the default

- `shell.spec.ts`: with a light OS preference, the page starts dark. "Switch to light theme" removes `.dark`, and the choice survives a reload.
- `quality.spec.ts`: OS emulation no longer selects the scheme, so each axe run sets `localStorage.theme` to `"light"` or `"dark"` with `page.addInitScript` before navigating.
- New e2e checks for the spec scenarios that can be read from computed style: dark background `rgb(7, 7, 7)`, body text not monospace, `h1` stack contains Space Grotesk and Inter with `-0.02em` tracking, `code` stack contains JetBrains Mono, manifest colours.

## Risks / Trade-offs

- [Brand red sits next to the destructive red] → destructive keeps its own value, and the spec requires destructive actions to carry a label or icon. Audit existing destructive uses on the public site during implementation (contact form validation and send errors).
- [Dark primary buttons use near-black text, not the white the source site may show] → required for AA (white on `#ff3333` is 3.6:1). The gradient utility stays available for large decorative display text, where 3:1 applies.
- [Space Grotesk adds a webfont download] → one variable file per subset, `display: swap`, metric-matched fallback. Check Lighthouse CLS and LCP against `docs/baseline` and the `lighthouserc.json` budgets before merge.
- [Returning visitors with no stored choice and a light OS will see the site turn dark] → intended (spec: dark default). Anyone who used the toggle keeps their choice.
- [Body text loses its monospace character, reversing D18] → user decision. Body text also leaves `docs/font.md`'s native OS stack for Space Grotesk (D4), so every platform shows the same face. JetBrains Mono remains for technical text, so the developer tone survives in tags, numbers and code.
- [The split hasn't landed, or left admin routes or shared styles in `apps/web`] → task 0.1 blocks the work until `apps/web/src/app/admin` is gone and the admin app no longer imports `ui-theme-default/theme.css`.

## Migration Plan

Single PR on a feature branch, opened after `split-admin-app` is merged. No data or API impact. Verify with `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm e2e` (axe in both schemes), and a Lighthouse run compared with `docs/baseline`. Rollback is reverting the PR. Visitors' stored theme choices are unaffected either way.
