# Proposal

## Why

The site header's logo is a placeholder: the text "Sh" in a thin grey ring, styled with utility classes. `docs/sh-boutique-logo-svg-spec.md` defines a proper SH monogram emblem (a double ring, the letters `SH`, and two pairs of diagonal accent lines outside the ring). Its champagne-gold-on-teal palette belongs to a different identity, though; on this site the mark should carry the red→orange brand gradient the theme already uses for calls to action and display text.

## What Changes

- Replace the header's "Sh" text logo with an inline SVG of the SH monogram emblem: two concentric rings, `Sh` (capital S, lowercase h) centred inside, and two parallel diagonal accent lines at about -30° that show only outside the outer ring, on the top-right and bottom-left.
- Colour it with the site's brand gradient strategy instead of the spec's palette:
  - Rings and accent lines: one continuous left-to-right gradient from the brand start colour (`--brand-from`, `#ff3333`) to the brand end colour (`--brand-to`, `#ff9248`), read from the theme tokens rather than hard-coded.
  - Letters `Sh`: the spec's `SH` set as capital S and lowercase h, smaller than the spec's size, in the scheme's foreground colour (off-white in dark, near-black in light) in the site's heading face, replacing the spec's cream white.
  - No background fill: the spec's deep teal square is dropped and the mark sits on the header's own surface in both schemes.
- Adapt the spec's 512×512 showcase geometry for a ~32px header mark: a tight viewBox around the emblem and heavier strokes and a wider ring gap so the rings stay distinct at that size.
- The link keeps its current accessible name ("SH, {site name}, home" and its Bangla equivalent) and destination; the SVG itself is decorative.
- Out of scope: the favicon, Apple touch icon, PWA icons and Open Graph images (they keep the current artwork; a follow-up can derive them from this mark); the admin app; the 800×500 banner variant mentioned in the spec.

## Capabilities

### New Capabilities

- `brand-logo`: the public site's logo mark: its form, how it is coloured from the brand tokens in each colour scheme, where it appears, and its accessibility.

### Modified Capabilities

<!-- None. The logo reads colour only from existing brand and semantic tokens, so the design-tokens requirements are unchanged. -->

## Impact

- `packages/ui-theme-default/src/layout/site-header.tsx`: the home link renders the new mark instead of the "Sh" text.
- New component in `packages/ui-theme-default/src/primitives/` holding the monogram SVG.
- `packages/ui-theme-default/src/stories/`: a story showing the mark in both schemes.
- `apps/web/e2e/shell.spec.ts`: assert the header home link shows the mark and keeps its accessible name.
- No new dependencies, tokens or fonts; `docs/sh-boutique-logo-svg-spec.md` stays as the source reference.
