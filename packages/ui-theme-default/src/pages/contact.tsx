import type { ContactPageVM } from "@portfolio/contracts";
import type { ThemeActions } from "@portfolio/contracts/theme";
import { PageFrame } from "../primitives/page";
import { Section } from "../primitives/section";
import { Profiles } from "../sections/profiles";
import { ContactForm } from "./contact-form";

export function ContactPage({
  vm,
  action,
}: {
  vm: ContactPageVM;
  action: ThemeActions["contact"];
}) {
  return (
    <PageFrame title="Contact" lede={vm.intro}>
      <ContactForm action={action} siteKey={vm.turnstileSiteKey} />
      {vm.links.length > 0 ? (
        <Section id="elsewhere" title="Or find me on">
          <Profiles vm={{ links: vm.links }} title={null} />
        </Section>
      ) : null}
    </PageFrame>
  );
}
