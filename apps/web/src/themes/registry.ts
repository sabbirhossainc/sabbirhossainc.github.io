import { CONTRACTS_MAJOR } from "@portfolio/contracts";
import type { Theme, ThemePages } from "@portfolio/contracts/theme";
import { defaultTheme } from "@portfolio/ui-theme-default";
import { type ComponentProps, createElement } from "react";

/**
 * Installed themes (D62). Adding one is a new entry here; nothing else in the
 * app, SDK or database changes. The admin's `site.theme` picks the active one.
 */
export class ThemeRegistry {
  private themes = new Map<string, Theme>();

  constructor(private fallback: Theme) {
    this.register(fallback);
  }

  register(theme: Theme): this {
    if (theme.contracts !== CONTRACTS_MAJOR)
      throw new Error(
        `Theme ${theme.id} targets contracts ${theme.contracts}.x, not ${CONTRACTS_MAJOR}.x`,
      );
    if (this.themes.has(theme.id)) throw new Error(`Theme ${theme.id} is already registered`);
    this.themes.set(theme.id, theme);
    return this;
  }

  ids(): string[] {
    return [...this.themes.keys()];
  }

  /** Unknown ids fall back to the default theme. */
  get(id: string | null | undefined): Theme {
    return (id && this.themes.get(id)) || this.fallback;
  }

  /** A page component from the theme, else the default theme's. */
  page<K extends keyof ThemePages>(theme: Theme, key: K): ThemePages[K] {
    return (theme.pages[key] ?? this.fallback.pages[key]) as ThemePages[K];
  }

  /** Renders a page with the theme's component (or the default's). */
  render<K extends keyof ThemePages>(theme: Theme, key: K, props: ComponentProps<ThemePages[K]>) {
    return createElement(this.page(theme, key) as never, props as never);
  }

  section<K extends keyof Theme["sections"]>(theme: Theme, key: K): Theme["sections"][K] {
    return theme.sections[key] ?? this.fallback.sections[key];
  }
}

export const themes = new ThemeRegistry(defaultTheme);
