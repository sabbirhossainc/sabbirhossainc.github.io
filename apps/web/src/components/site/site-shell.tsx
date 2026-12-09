import type { NavVM, SiteSettingsVM } from "@portfolio/contracts";
import type { ReactNode } from "react";
import { MobileDock } from "./mobile-dock";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { SkipLink } from "./skip-link";

/** Public page frame: skip link, header, main, footer, and the Dock on phones. */
export function SiteShell({
  site,
  nav,
  children,
}: {
  site: SiteSettingsVM;
  nav: NavVM;
  children: ReactNode;
}) {
  return (
    <>
      <SkipLink />
      <SiteHeader site={site} nav={nav} />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter site={site} nav={nav} />
      <MobileDock site={site} nav={nav} />
    </>
  );
}
