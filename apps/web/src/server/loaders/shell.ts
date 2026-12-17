import "server-only";
import { type Locale, NavVM, SiteSettingsVM } from "@portfolio/contracts";
import type { Viewer } from "@portfolio/portfolio-sdk";
import { ACTIVE_THEME } from "@/themes/active-id";
import { getFlags } from "../public";
import { buildNav } from "./nav";

/** Until Phase 7 adds sign-in, every visitor is a guest. */
const GUEST: Viewer = { isOwner: false };

/** Everything the header, footer and Dock need, as parsed view models. */
export async function getShell(locale: Locale = "en") {
  const flags = await getFlags();
  const locales: Locale[] = ["en"];
  if (flags["locale.bn"] === "live") locales.push("bn");
  const site = SiteSettingsVM.parse({
    siteName: "Md. Sabbir Hossain",
    locale,
    locales,
    theme: ACTIVE_THEME,
    colorScheme: "system",
    year: await currentYear(),
  });
  return { site, nav: NavVM.parse(buildNav(flags, GUEST, locale)) };
}

async function currentYear() {
  "use cache";
  return new Date().getFullYear();
}
