import "server-only";
import type { SiteSettingsVM } from "@portfolio/contracts";
import { themes } from "./registry";

/** The theme for a request: the one named in code (themes/active-id.ts), else the default. */
export const activeTheme = (site: SiteSettingsVM) => themes.get(site.theme);
