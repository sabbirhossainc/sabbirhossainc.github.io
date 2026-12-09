import "server-only";
import type { SiteSettingsVM } from "@portfolio/contracts";
import { themes } from "./registry";

/** The theme for a request. The owner-only `?theme=` preview arrives with sign-in (Phase 7). */
export const activeTheme = (site: SiteSettingsVM) => themes.get(site.theme);
