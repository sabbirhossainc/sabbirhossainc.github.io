import "server-only";
import type { SiteSettingsVM } from "@portfolio/contracts";
import { themes } from "./registry";

/** The theme for a request. The owner previews another one at /admin/preview?theme=… */
export const activeTheme = (site: SiteSettingsVM) => themes.get(site.theme);
