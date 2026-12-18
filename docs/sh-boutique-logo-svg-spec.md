# SH Monogram Logo — SVG Generation Specification

## 1. Overview & Aesthetic
- **Style:** Minimalist, upscale luxury boutique apparel monogram emblem.
- **Composition:** Symmetrical circular badge centered on a solid dark background, accented by two diagonal parallel line pairs extending from opposite sides of the ring.
- **Mood:** Refined, modern, editorial, high-contrast.

---

## 2. Color Palette

| Role | Color Name | Hex Code | Notes |
| :--- | :--- | :--- | :--- |
| **Background** | Deep Forest Teal | `#001D1A` | Very dark green-black matte backdrop |
| **Emblem / Strokes** | Champagne Gold | `#C9B080` | Used for both concentric rings and diagonal accent lines |
| **Monogram Text** | Soft Cream White | `#F5F5EE` | High-contrast fill for the centered `SH` letters |

---

## 3. Canvas & Coordinate System
- **Recommended ViewBox:** `0 0 512 512` (square, scalable) or `0 0 800 500` (landscape banner).
- **Center Point:** `(cx, cy) = (256, 256)` for a `512 × 512` canvas.

---

## 4. Structural Elements

### A. Background
- Full-bleed rectangle covering the entire `viewBox`.
- Solid fill: `#001D1A`.

### B. Concentric Rings (Double Border)
- **Outer Circle:**
  - Centered at `(256, 256)`.
  - Radius: `~105px` (about 20–21% of canvas height).
  - Stroke: `#C9B080`, width `~3.5px`, no fill.
- **Inner Circle:**
  - Centered at `(256, 256)`.
  - Radius: `~92px` (creating a clean `~13px` dark gap between rings).
  - Stroke: `#C9B080`, width `~3.5px`, no fill.

### C. Diagonal Parallel Accent Lines
- **Angle:** Tilted upward from bottom-left to top-right at roughly **`-28°` to `-30°`** (in SVG coordinates where Y increases downward).
- **Arrangement:** Two parallel line tracks passing symmetrically near the center, interrupted cleanly by the outer circle so they only appear **outside** the emblem:
  - **Upper track:** Offset slightly above the circle center (e.g., `-22px` perpendicular offset from center).
  - **Lower track:** Offset slightly below the circle center (e.g., `+22px` perpendicular offset from center).
- **Length:** Each protruding segment extends roughly **`55px` to `65px`** past the outer ring on both the top-right and bottom-left sides.
- **Styling:**
  - Stroke: `#C9B080`
  - Stroke width: `~3px` (matching or slightly thinner than the ring strokes)
  - Linecap: `butt` or `round`

### D. Monogram Typography (`SH`)
- **Text:** `SH` (uppercase, no period or extra spacing needed; tight-to-normal kerning).
- **Placement:** Centered horizontally and vertically inside the inner ring (`x="256"`, `y="256"`, adjusted optically for vertical baseline).
- **Color:** `#F5F5EE` (fill only, no stroke).
- **Font Characteristics:**
  - Bold geometric sans-serif / slightly rounded modern display typeface.
  - Clean terminals, sturdy stems, balanced `S` and `H` widths.
  - Suggested font fallbacks: `'Montserrat', 'Futura', 'Nunito Sans', 'Arial Black', sans-serif`.
  - Approximate font size: **`76px`–`84px`** on a `512 × 512` viewBox (spanning roughly 55–65% of the inner circle's diameter).

---

## 5. Layering Order (Back to Front)
1. Solid dark green-teal background rectangle (`#001D1A`).
2. Diagonal parallel accent lines (`#C9B080`) — *or masked/clipped outside the outer circle*.
3. Outer concentric circle (`#C9B080`).
4. Inner concentric circle (`#C9B080`).
5. Centered `SH` monogram text (`#F5F5EE`).

---

## 6. Reference Prompt (for AI SVG Generators)
> Generate a clean, flat, scalable vector SVG logo on a solid deep forest teal background (`#001D1A`) with a `512x512` viewBox. In the exact center (`256, 256`), draw a luxury boutique monogram emblem consisting of two thin concentric circles in champagne gold (`#C9B080`, stroke-width `3.5px`, radii `105px` and `92px`). Add two pairs of short parallel diagonal accent lines in champagne gold (`#C9B080`, stroke-width `3px`) angled upward at `-30°`, protruding cleanly outward from the top-right and bottom-left sides of the outer ring without crossing inside the circle. Inside the inner circle, center the bold uppercase letters `SH` in soft cream white (`#F5F5EE`) using a clean, bold geometric sans-serif display font (`~78px`). Keep all shapes crisp, minimal, and free of gradients, shadows, or extra textures.
