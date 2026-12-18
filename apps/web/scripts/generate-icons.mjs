/**
 * Regenerates the site's tab and app icons from the default theme's brand
 * tokens: an "Sh" monogram in Space Grotesk Bold on the --brand-from →
 * --brand-to gradient, lettered in --cta-foreground (white), as the CTAs are.
 *
 *   node apps/web/scripts/generate-icons.mjs
 *
 * Run it again after changing those tokens in
 * packages/ui-theme-default/src/theme.css. It downloads the font from Google
 * Fonts (the same source next/font uses), so it needs network access.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createElement as h } from "react";
import { ImageResponse } from "next/og.js";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const THEME = here("../../../packages/ui-theme-default/src/theme.css");
const APP = here("../src/app/");
const PUBLIC = here("../public/");

const css = await readFile(THEME, "utf8");
/** The first (light, :root) definition of a token; the brand ones are shared. */
function token(name) {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,8})`));
  if (!m) throw new Error(`theme.css has no hex value for --${name}`);
  return m[1];
}
const from = token("brand-from");
const to = token("brand-to");
const ink = token("cta-foreground");

async function spaceGroteskBold() {
  // A plain user agent gets TrueType URLs; satori can't read woff2.
  const sheet = await fetch("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700", {
    headers: { "user-agent": "curl/8" },
  }).then((r) => r.text());
  const url = sheet.match(/url\((https:[^)]+\.ttf)\)/)?.[1];
  if (!url) throw new Error("Google Fonts returned no TrueType URL");
  return fetch(url).then((r) => r.arrayBuffer());
}
const font = await spaceGroteskBold();

/** `rounded`: a rounded tile for tabs and Android; full bleed for iOS, which masks it itself. */
async function render(size, { rounded = true } = {}) {
  const image = new ImageResponse(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage: `linear-gradient(135deg, ${from}, ${to})`,
          borderRadius: rounded ? Math.round(size * 0.22) : 0,
          color: ink,
          fontFamily: "Space Grotesk",
          fontSize: Math.round(size * 0.54),
          letterSpacing: `${-0.05 * size * 0.54}px`,
          // Optical centring: the monogram has no descender.
          paddingBottom: Math.round(size * 0.04),
        },
      },
      "Sh",
    ),
    {
      width: size,
      height: size,
      fonts: [{ name: "Space Grotesk", data: font, weight: 700, style: "normal" }],
    },
  );
  return Buffer.from(await image.arrayBuffer());
}

/** An ICO whose entries are PNGs (supported by every current browser). */
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, i) => {
    const at = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, at);
    header.writeUInt8(size >= 256 ? 0 : size, at + 1);
    header.writeUInt8(0, at + 2);
    header.writeUInt8(0, at + 3);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(png.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map((i) => i.png)]);
}

const icon16 = await render(16);
const icon32 = await render(32);
await writeFile(APP + "icon1.png", icon16);
await writeFile(APP + "icon2.png", icon32);
await writeFile(
  APP + "favicon.ico",
  ico([
    { size: 16, png: icon16 },
    { size: 32, png: icon32 },
  ]),
);
await writeFile(APP + "apple-icon.png", await render(180, { rounded: false }));
await writeFile(PUBLIC + "android-chrome-192x192.png", await render(192));
await writeFile(PUBLIC + "android-chrome-512x512.png", await render(512));
console.log(`Icons written: ${from} → ${to}, ink ${ink}`);
