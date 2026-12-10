import type { NavVM, SiteSettingsVM } from "@portfolio/contracts";
import Link from "next/link";
import { Container } from "../primitives/section";
import { ui } from "../strings";

/** Static footer (v1's fixed one covered content): coming-soon pages, RSS, current year. */
export function SiteFooter({ site, nav }: { site: SiteSettingsVM; nav: NavVM }) {
  const t = ui(site.locale);
  return (
    <footer className="mt-auto border-t pb-24 lg:pb-0">
      <Container className="flex flex-col gap-3 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {site.year} {site.siteName}
        </p>
        <nav aria-label={t.footerNav}>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {nav.footer.map((item) => (
              <li key={item.key}>
                <Link href={item.href} className="hover:text-primary">
                  {item.label}
                  {item.key !== "rss" ? <span className="sr-only"> {t.comingSoonSr}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </footer>
  );
}
