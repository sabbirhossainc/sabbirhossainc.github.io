# Design

## Context

- The home link in `packages/ui-theme-default/src/layout/site-header.tsx` is a 32px round `Link` holding the text "Sh", outlined with `ring-1 ring-foreground/20`. Its accessible name comes from `ui(locale).logoLabel(siteName)` in `strings.ts`. `SiteHeader` is a server component, rendered once per page by `SiteShell`. The header bar is `h-14` (56px).
- The brand gradient is defined once in `theme.css`: `--brand-from: #ff3333`, `--brand-to: #ff9248`, `--brand-gradient: linear-gradient(90deg, …)`, the same in both schemes. The design-tokens spec lets components use brand tokens and exempts purely decorative gradient colour from text contrast.
- `docs/sh-boutique-logo-svg-spec.md` describes the emblem on a 512×512 canvas: rings r=105 and r=92 with 3.5px strokes, accent tracks ±22px from centre at -30°, 55–65px long past the ring, letters ~78px. At header size (about 32px tall) those strokes would render near 0.6px and the 13px ring gap would close up, so the geometry needs retuning.
- In Bangla, `globals.css` forces `.font-heading` elements to Anek Bangla (`:lang(bn) :is(h1, h2, h3, .font-heading)`), which has no Latin glyphs of its own.

## Goals / Non-Goals

**Goals:**

- One component that draws the emblem from named geometry constants, coloured from the theme tokens, with no hard-coded colour.
- Crisp and legible at the header size, in both schemes, in both locales.

**Non-Goals:**

- Favicon, PWA icons, Apple touch icon and OG images (proposal: out of scope).
- Animating the logo.
- A configurable or admin-editable logo.

## Decisions

### D1. Inline SVG component, not an image file

A new `BrandLogo` component in `packages/ui-theme-default/src/primitives/brand-logo.tsx` returns an inline `<svg>`. Inline is the only way for the strokes to read `var(--brand-from)`/`var(--brand-to)` and the letters to read `currentColor`, so the mark follows the tokens and the colour scheme with no extra request.
_Alternatives:_ a static `.svg` in `public/` loaded by `<img>` can't see the page's CSS variables or the scheme, so it would need two files and hard-coded colours; a CSS `mask-image` with `bg-brand-gradient` handles the gradient but not two-colour content (gradient strokes plus foreground letters) without two layers.

### D2. Gradient: one user-space linear gradient across the emblem

A single `<linearGradient gradientUnits="userSpaceOnUse">` runs horizontally from the emblem's leftmost to its rightmost extent (the ends of the bottom-left and top-right accent lines). Its two stops set `stop-color` through `style` to `var(--brand-from)` and `var(--brand-to)`. Rings and accent lines all use `stroke="url(#id)"`, so the colour sweeps continuously across the whole mark, left red to right orange, matching the 90° direction of `--brand-gradient` and the CTA buttons.
_Alternative:_ `objectBoundingBox` units per element would restart the gradient on every line and give each ring its own sweep; that reads as several gradients rather than one mark.

The gradient `id` comes from React's `useId()` (allowed in server components), with characters other than letters, digits, `-` and `_` stripped, so it is a safe `url(#…)` reference and two marks on one page (as in the stories) don't collide.

### D3. Letters: `<text>` in the Latin heading face, filled with `currentColor`

`Sh` (capital S, lowercase h, by request) is an SVG `<text>` centred at the ring centre: `text-anchor="middle"`, with the baseline set half a cap height below the centre (the h's ascender matches the cap height), which is more consistent across browsers than `dominant-baseline`, weight 700, slight negative letter-spacing, `fill="currentColor"`. The link sets `text-foreground`, so the letters are `#f5f5f5` in dark and `#0a0a0a` in light. The font family is set inline to `var(--font-space-grotesk), system-ui, sans-serif` rather than through the `font-heading` class, so the Bangla override doesn't switch the letters to Anek Bangla.
_Alternative:_ outlining the letters to `<path>`s from Space Grotesk (OFL allows it) makes the mark independent of font loading. Rejected for now: it needs a one-off outlining step and the outlines would drift from the heading face if it changes. The cost of `<text>` is a brief fallback-face render before Space Grotesk loads (it is already preloaded for headings); revisit if that flash is noticeable.

### D4. Header-tuned geometry

The component keeps the spec's centre `(256, 256)` and angle, and changes only what must change at ~32px:

| Element       | Spec (512 canvas)                                | Header mark                                              |
| :------------ | :----------------------------------------------- | :------------------------------------------------------- |
| Outer ring    | r 105, stroke 3.5                                | r 104, stroke 8                                          |
| Inner ring    | r 92, stroke 3.5                                 | r 86, stroke 8                                           |
| Accent tracks | ±22 from centre, -30°, 55–65 past ring, stroke 3 | ±22 from centre, -30°, 60 past ring, stroke 7, butt caps |
| Letters       | ~78px                                            | ~76 units, weight 700, `Sh`                              |
| Background    | `#001D1A` rect                                   | none                                                     |

At 32px tall that gives strokes of about 1.2px and a clear gap of about 1.5px between the rings. The values are a starting point to be checked by eye at DPR 1 and 2 and adjusted in the constants.

Each accent line is computed from the constants, not hand-placed: with direction `d = (cos 30°, -sin 30°)` and normal `n = (sin 30°, cos 30°)`, a track at offset `o` meets the outer ring at `t₀ = √(r² − o²)` and its outside segment runs from `C + t₀·d + o·n` to `C + (t₀ + L)·d + o·n`; the bottom-left segment is its point reflection through `C`. Lines start on the ring's centreline and are drawn **before** the rings, so a butt cap's corner lands under the ring stroke and no line shows inside the ring.

The viewBox is cropped to the emblem's bounds plus half a stroke (about `100 146 312 220`, roughly 1.42:1), so the mark fills its box. The `<svg>` gets `width`/`height` attributes for its intrinsic ratio and `class="h-8 w-auto"` in the header (about 45×32px).

### D5. The link wraps the mark; presentation moves to the link

The `Link` keeps its `href` and `aria-label`, drops the round ring and "Sh" text, and becomes `inline-flex shrink-0 items-center rounded-md text-foreground` with the existing `focus-visible:ring-2 focus-visible:ring-primary/50` focus style, so the focus ring outlines the whole emblem. The `<svg>` is `aria-hidden="true"` and `focusable="false"`, so the name is announced once. Hover adds a soft brand glow (`drop-shadow` from `--brand-from` mixed toward transparent) with a short `filter` transition: it signals interactivity without movement, so reduced-motion needs no special case.

## Risks / Trade-offs

- [The orange end of the gradient is low contrast on the light background (about 2.3:1)] → The mark is a logo inside a link that has a text name; logos are exempt from the WCAG contrast criteria, and the design-tokens spec already exempts decorative gradient colour. The letters carry the identity in full foreground contrast.
- [The mark is wider than the old 32px circle (about 45px) and could crowd the header at 320px wide] → Checked at 320px and 375px: no overflow.
- [Thin diagonal strokes can look soft at DPR 1] → Strokes are sized to at least ~1.25px rendered; verify at DPR 1 and adjust stroke constants if needed.
- [Letters render in the fallback face until Space Grotesk loads] → Same behaviour as every heading on the site; outlining (D3 alternative) is the fix if needed.

## Migration Plan

A visual-only change to one component; it ships with the next deploy. Rollback is reverting the commit. No data, config or token changes.
