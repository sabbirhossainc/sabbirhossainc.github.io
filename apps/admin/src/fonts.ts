import { Inter, Noto_Sans_Bengali } from "next/font/google";

/**
 * Inter, variable, for all admin text (spec admin-appearance). The variable
 * axis is what makes the brief's 440 and 530 weights possible.
 */
export const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

/** Inter has no Bengali glyphs; Bangla translations in forms fall back to this. */
export const bengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  variable: "--font-noto-bengali",
  display: "swap",
  preload: false,
});
