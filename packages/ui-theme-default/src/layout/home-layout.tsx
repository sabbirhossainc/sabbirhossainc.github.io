import type { HomeLayoutProps } from "@portfolio/contracts/theme";
import { Container } from "../primitives/section";
import { SectionNav } from "./section-nav";

/**
 * Brittany-style split from 1024px: a sticky left column (44%) with identity,
 * section links and profiles; the right column scrolls. One column below.
 */
export function HomeLayout({ lead, toc, locale, children }: HomeLayoutProps) {
  return (
    <Container className="lg:flex lg:justify-between lg:gap-8">
      <div className="flex flex-col gap-10 pt-12 pb-6 lg:sticky lg:top-14 lg:flex lg:max-h-[calc(100dvh-3.5rem)] lg:w-[44%] lg:flex-col lg:justify-between lg:py-20">
        <div className="flex flex-col gap-8">{lead}</div>
        <SectionNav items={toc} locale={locale} />
      </div>
      <div className="pb-16 lg:w-[52%] lg:max-w-[640px] lg:py-12">{children}</div>
    </Container>
  );
}
