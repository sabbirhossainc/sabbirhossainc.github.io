import type { ContactPageVM } from "@portfolio/contracts";
import type { ThemeActions } from "@portfolio/contracts/theme";
import { PageFrame } from "../primitives/page";
import { Section } from "../primitives/section";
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
    <PageFrame title={t.contact} lede={vm.intro}>
      <ContactForm action={action} siteKey={vm.turnstileSiteKey} locale={vm.site.locale} />
      {vm.links.length > 0 ? (
        <Section id="elsewhere" title={t.findMeOn}>
          <Profiles vm={{ links: vm.links }} title={null} locale={vm.site.locale} />
        </Section>
      ) : null}
    </PageFrame>
  );
}
