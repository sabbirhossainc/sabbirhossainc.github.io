import type { HomeLayoutProps } from "@portfolio/contracts/theme";
import { Container } from "../primitives/section";
import { SectionNav } from "./section-nav";

/**
 * A full-width band at the top with identity (hero, with the photo on its
 * right, and profiles), a divider, then the sections. From 1024px the section
 * links sit in a sticky narrow column on the left; one column below that.
 */
export function HomeLayout({ lead, toc, locale, children }: HomeLayoutProps) {
  return (
    <Container>
      <div className="flex flex-col gap-8 pt-12 pb-10 lg:pt-20 lg:pb-14">{lead}</div>
      <hr className="border-border" />
      <div className="lg:flex lg:justify-between lg:gap-8">
        <div className="hidden lg:block lg:w-[24%]">
          <div className="lg:sticky lg:top-14 lg:py-12">
            <SectionNav items={toc} locale={locale} />
          </div>
        </div>
        <div className="pt-10 pb-16 lg:w-[70%] lg:max-w-[720px] lg:py-12">{children}</div>
      </div>
    </Container>
  );
}
