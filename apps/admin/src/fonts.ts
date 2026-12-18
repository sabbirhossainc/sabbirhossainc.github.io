import { Noto_Sans_Bengali, Space_Grotesk } from "next/font/google";

/** The preset's font (shadcn preset b7DMt9OZ0): body and headings alike. */
export const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext"],
  variable: "--font-space-grotesk",
  display: "swap",
});

/** Space Grotesk has no Bengali glyphs; Bangla translations in forms fall back to this. */
export const bengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  variable: "--font-noto-bengali",
  display: "swap",
  preload: false,
});
