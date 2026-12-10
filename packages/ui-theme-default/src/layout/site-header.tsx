import type { NavVM, SiteSettingsVM } from "@portfolio/contracts";
import type { ThemeActions } from "@portfolio/contracts/theme";
import Link from "next/link";
import { Container } from "../primitives/section";
import { localePath } from "../primitives/paths";
import { CommandMenu } from "./command-menu";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/** Sticky header with backdrop blur. Below 1024px the links move to the Dock. */
export function SiteHeader({
  site,
  nav,
  search,
}: {
  site: SiteSettingsVM;
  nav: NavVM;
  search: ThemeActions["search"];
}) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/65">
      <Container className="flex h-14 items-center justify-between gap-4">
        <Link
          href={localePath(site.locale, "/")}
          className="font-heading text-base font-bold tracking-tight"
          aria-label={`SH, ${site.siteName}, home`}
        >
          SH
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <NavLinks primary={nav.primary} more={nav.more} />
        </nav>
        <div className="flex items-center gap-2">
          <CommandMenu nav={nav} search={search} searchHref={localePath(site.locale, "/search")} />
          <ThemeToggle className="hidden lg:inline-flex" />
        </div>
      </Container>
    </header>
  );
}
