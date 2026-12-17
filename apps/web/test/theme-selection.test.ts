import type { SiteSettingsVM } from "@portfolio/contracts";
import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { getDb, tables } from "../src/server/container";
import { getShell } from "../src/server/loaders/shell";
import { activeTheme } from "../src/themes/active";
import { ACTIVE_THEME } from "../src/themes/active-id";

const setStoredTheme = (value: string) =>
  getDb().update(tables.setting).set({ value }).where(eq(tables.setting.key, "site.theme"));

/** Spec public-theme-selection: the theme is chosen in code, not by a setting. */
describe("public theme selection", () => {
  afterAll(() => setStoredTheme("default"));

  it("ignores the stored site.theme setting", async () => {
    await setStoredTheme("something-else");
    const { site } = await getShell("en");
    expect(site.theme).toBe(ACTIVE_THEME);
    expect(activeTheme(site).id).toBe(ACTIVE_THEME);
  });

  it("falls back to the default theme for an unregistered name", async () => {
    const { site } = await getShell("en");
    const other: SiteSettingsVM = { ...site, theme: "not-registered" };
    expect(activeTheme(other).id).toBe("default");
  });
});
