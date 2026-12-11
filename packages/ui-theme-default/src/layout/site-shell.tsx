import type { LayoutProps } from "@portfolio/contracts/theme";
import { MobileDock } from "./mobile-dock";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { SkipLink } from "./skip-link";
import { Spotlight } from "./spotlight";

/** Public page frame: skip link, header, main, footer, and the Dock on phones. */
export function SiteShell({ site, nav, actions, slots, children }: LayoutProps) {
  return (
    <>
      <SkipLink locale={site.locale} />
      {slots?.banner}
      <div aria-hidden className="site-backdrop pointer-events-none fixed inset-0 -z-20" />
      <Spotlight />
      <SiteHeader site={site} nav={nav} search={actions.search} end={slots?.headerEnd} />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter site={site} nav={nav} />
      <MobileDock site={site} nav={nav} />
    </>
  );
}
