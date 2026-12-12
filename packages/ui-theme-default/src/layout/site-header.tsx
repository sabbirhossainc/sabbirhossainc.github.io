import type { NavVM, SiteSettingsVM } from "@portfolio/contracts";
import type { ThemeActions } from "@portfolio/contracts/theme";
import Link from "next/link";
import { Container } from "../primitives/section";
import { localePath } from "../primitives/paths";
import { ui } from "../strings";
import { CommandMenu } from "./command-menu";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/** Sticky header with backdrop blur. Below 1024px the links move to the Dock. */
export function SiteHeader({
  site,
  nav,
  search,
  end,
}: {
  site: SiteSettingsVM;
  nav: NavVM;
  search: ThemeActions["search"];
  end?: React.ReactNode;
}) {
  const t = ui(site.locale);
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md supports-backdrop-filter:bg-background/65">
      <Container className="flex h-14 items-center justify-between gap-4">
        <Link
          href={localePath(site.locale, "/")}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full font-heading text-base font-bold tracking-tight ring-1 ring-foreground/20 transition hover:ring-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          aria-label={t.logoLabel(site.siteName)}
        >
          Sh
        </Link>
        <nav aria-label={t.mainNav} className="hidden lg:block">
          <NavLinks primary={nav.primary} more={nav.more} locale={site.locale} />
        </nav>
        <div className="flex items-center gap-2">
          {end}
          <CommandMenu
            nav={nav}
            search={search}
            searchHref={localePath(site.locale, "/search")}
            locale={site.locale}
          />
          <ThemeToggle className="hidden lg:inline-flex" locale={site.locale} />
        </div>
      </Container>
    </header>
  );
}
