import { JetBrains_Mono, Noto_Sans_Bengali } from "next/font/google";

/**
 * D18: JetBrains Mono is shipped. SF Mono is never shipped (Apple's licence);
 * the body stack in globals.css starts with ui-monospace / SFMono-Regular so
 * Apple devices render the system SF Mono and everyone else JetBrains Mono.
 */
export const jetbrains = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jetbrains",
  display: "swap",
});

/** Neither mono face has Bengali glyphs. Preloaded only by the /bn layout (Phase 12). */
export const bengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  variable: "--font-noto-bengali",
  display: "swap",
  preload: false,
});
