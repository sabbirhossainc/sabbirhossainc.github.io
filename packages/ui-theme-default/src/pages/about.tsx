import type { AboutPageVM } from "@portfolio/contracts";
import { Avatar, AvatarFallback, AvatarImage } from "@portfolio/ui/components/avatar";
import { Button } from "@portfolio/ui/components/button";
import Link from "next/link";
import { RenderedHtml } from "../primitives/markdown";
import { PageFrame } from "../primitives/page";
import { Section } from "../primitives/section";
import { ui } from "../strings";
import { Profiles } from "../sections/profiles";

export function AboutPage({ vm }: { vm: AboutPageVM }) {
  const t = ui(vm.site.locale);
  return (
    <PageFrame title={t.about} lede={`${vm.name} · ${vm.headline}`} wide>
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(16rem,0.7fr)] md:gap-12">
        <div className="min-w-0">
          {vm.avatar ? (
            <Avatar className="mb-8 size-28">
              <AvatarImage src={vm.avatar.src} alt={vm.avatar.alt} />
              <AvatarFallback>SH</AvatarFallback>
            </Avatar>
          ) : null}
          <RenderedHtml html={vm.bioHtml} />
          {vm.facts.length > 0 ? (
            <Section id="facts" title={t.facts}>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[10rem_1fr]">
                {vm.facts.map((f) => (
                  <div key={f.label} className="contents">
                    <dt className="text-sm text-muted-foreground">{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </dl>
            </Section>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-8">
          {vm.knownFor.length > 0 ? (
            <Section id="known-for" title={t.knownFor} className="py-0">
              <ul className="flex flex-col gap-3">
                {vm.knownFor.map((k) => (
                  <li key={k} className="border-l-2 border-highlight pl-4">
                    {k}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
          <Section id="elsewhere" title={t.elsewhere} className="py-0">
            <div className="flex flex-col gap-4">
              <Profiles vm={{ links: vm.links }} title={null} locale={vm.site.locale} />
              <div className="flex flex-wrap gap-2">
                {vm.resume ? (
                  <Button asChild>
                    <a href={vm.resume.href} download>
                      {vm.resume.label}
                    </a>
                  </Button>
                ) : null}
                <Button asChild variant={vm.resume ? "outline" : "default"}>
                  <Link href={vm.contact.href}>{vm.contact.label}</Link>
                </Button>
              </div>
            </div>
          </Section>
        </div>
      </div>
    </PageFrame>
  );
}
