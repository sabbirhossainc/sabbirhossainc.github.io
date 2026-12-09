/**
 * "@portfolio/contracts/theme": the React-typed Theme interface, kept out of the
 * main entry so view models stay framework-free (D62).
 */
import type { ComponentType, ReactNode } from "react";
import type { CONTRACTS_MAJOR, NavVM, SectionKey, SectionVMs, SiteSettingsVM } from "./index";

export interface Theme {
  id: string;
  /** The contract major this theme was built against. */
  contracts: typeof CONTRACTS_MAJOR;
  Layout: ComponentType<{ nav: NavVM; site: SiteSettingsVM; children: ReactNode }>;
  /** Missing sections fall back to the default theme, or are skipped. */
  sections: { [K in SectionKey]?: ComponentType<{ vm: SectionVMs[K]; title: string | null }> };
}
