import type { MetadataRoute } from "next";

/**
 * Served at /manifest.webmanifest and linked from every page. The tab icons
 * (favicon.ico, icon1.png, icon2.png, apple-icon.png) sit beside this file and
 * Next.js links them itself; the two Android sizes live in public/. Colours are
 * the default theme's light background and primary.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Md. Sabbir Hossain",
    short_name: "Sabbir",
    description: "Portfolio of Md. Sabbir Hossain, Full-stack Developer in Dhaka.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbfcfc",
    theme_color: "#0b6b63",
    icons: [
      { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
