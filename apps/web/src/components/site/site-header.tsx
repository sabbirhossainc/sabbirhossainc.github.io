import type { NavVM, SiteSettingsVM } from "@portfolio/contracts";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { NavLinks } from "./nav-links";
import { Container } from "./section";

/** Sticky header with backdrop blur. Below 1024px the links move to the Dock. */
export function SiteHeader({ site, nav }: { site: SiteSettingsVM; nav: NavVM }) {
  const home = site.locale === "en" ? "/" : `/${site.locale}`;
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/65">
      <Container className="flex h-14 items-center justify-between gap-4">
        <Link
          href={home}
          className="font-heading text-base font-bold tracking-tight"
          aria-label={`${site.siteName}, home`}
        >
          SH
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <NavLinks primary={nav.primary} more={nav.more} />
        </nav>
        <ThemeToggle className="hidden lg:inline-flex" />
      </Container>
    </header>
  );
}
