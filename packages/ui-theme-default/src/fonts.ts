import { JetBrains_Mono, Noto_Sans_Bengali, Space_Grotesk } from "next/font/google";

/**
 * Font roles (adopt-brand-theme-and-typography D4, replacing D18's all-mono
 * type). The stacks live in globals.css:
 * - headings: Space Grotesk, shipped here. Inter follows it in the stack by
 *   name only and is never downloaded; next/font's metric-matched fallback
 *   covers the swap.
 * - body, links and controls: Space Grotesk too, so all prose shares one face.
 * - code, tags, badges and figures: JetBrains Mono, shipped here.
 * Both are variable fonts, so no weight list.
 */
export const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const jetbrains = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  // Code, tags and figures only, rarely the largest paint: not preloaded, so
  // it doesn't compete with the heading face for early bandwidth.
  preload: false,
});

/** None of the Latin faces has Bengali glyphs. Preloaded only by the /bn layout (Phase 12). */
export const bengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  variable: "--font-noto-bengali",
  display: "swap",
  preload: false,
});
