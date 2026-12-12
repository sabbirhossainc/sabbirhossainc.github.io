import type { ContactPageVM } from "@portfolio/contracts";
import type { ThemeActions } from "@portfolio/contracts/theme";
import { Container, PageTitle, Section } from "../primitives/section";
import { Profiles } from "../sections/profiles";
import { ui } from "../strings";
import { ContactForm } from "./contact-form";

export function ContactPage({
  vm,
  action,
}: {
  vm: ContactPageVM;
  action: ThemeActions["contact"];
}) {
  const t = ui(vm.site.locale);
  return (
    <Container className="py-12 lg:py-16">
      <div
        className={
          vm.links.length > 0
            ? "grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(16rem,0.7fr)] md:gap-12"
            : undefined
        }
      >
        <div className="min-w-0">
          <header className="mb-8 flex flex-col gap-3">
            <PageTitle>{t.contact}</PageTitle>
            <div className="text-muted-foreground">{vm.intro}</div>
          </header>
          <ContactForm action={action} siteKey={vm.turnstileSiteKey} locale={vm.site.locale} />
        </div>
        {vm.links.length > 0 ? (
          <aside className="min-w-0">
            <Section id="elsewhere" title={t.findMeOn} className="py-0">
              <Profiles vm={{ links: vm.links }} title={null} locale={vm.site.locale} />
            </Section>
          </aside>
        ) : null}
      </div>
    </Container>
  );
}
