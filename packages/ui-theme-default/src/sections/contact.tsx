import type { ContactVM } from "@portfolio/contracts";
import type { Locale } from "@portfolio/contracts";
import { ui } from "../strings";
import { Button } from "@portfolio/ui/components/button";
import { ShineBorder } from "@portfolio/ui/components/shine-border";
import Link from "next/link";
import { external } from "../primitives/external";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";
import { SocialIcon } from "../primitives/social-icon";

export function Contact({
  vm,
  title,
  locale,
}: {
  vm: ContactVM;
  title: string | null;
  locale: Locale;
}) {
  const t = ui(locale);
  return (
    <Section id="contact" title={title ?? t.sectionContact}>
      <Reveal>
        <div className="glass-card relative flex flex-col gap-4 overflow-hidden rounded-xl border p-6">
          <ShineBorder shineColor={["var(--primary)", "var(--highlight)"]} />
          <p className="font-heading text-lg font-semibold">{vm.heading}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild>
              <Link href={vm.href}>{t.sendMessage}</Link>
            </Button>
            {vm.links.map((l) => (
              <Button key={l.href} asChild variant="outline">
                <a href={l.href} {...external}>
                  <SocialIcon platform={l.platform} />
                  {l.label}
                </a>
              </Button>
            ))}
          </div>
        </div>
      </Reveal>
    </Section>
  );
}
