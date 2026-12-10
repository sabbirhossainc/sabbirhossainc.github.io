import type { HeroVM } from "@portfolio/contracts";
import { AnimatedShinyText } from "@portfolio/ui/components/animated-shiny-text";
import { Avatar, AvatarFallback, AvatarImage } from "@portfolio/ui/components/avatar";
import { Button } from "@portfolio/ui/components/button";
import { MapPin } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@portfolio/contracts";
import { PageTitle } from "../primitives/section";
import { ui } from "../strings";

const initials = (name: string) =>
  name
    .replace(/^Md\.\s*/, "")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

/** Left column on desktop: who, what role, where now, and the two actions. */
export function Hero({ vm, locale }: { vm: HeroVM; title: string | null; locale: Locale }) {
  const t = ui(locale);
  return (
    <div lang={vm.lang} className="flex flex-col gap-4">
      {vm.avatar ? (
        <Avatar className="size-20 lg:hidden">
          <AvatarImage src={vm.avatar.src} alt={vm.avatar.alt} />
          <AvatarFallback>{initials(vm.name)}</AvatarFallback>
        </Avatar>
      ) : null}
      <PageTitle>{vm.name}</PageTitle>
      <p className="font-heading text-lg font-semibold text-primary">
        {vm.headline}
        {vm.company ? <span className="text-foreground">{t.atCompany(vm.company)}</span> : null}
      </p>
      <p className="max-w-[44ch] text-muted-foreground">{vm.tagline}</p>
      <p className="text-sm">{vm.stackLine}</p>
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <MapPin aria-hidden className="size-3.5" />
        {vm.location}
      </p>
      {vm.openToWork ? (
        <p className="w-fit rounded-full border px-3 py-1 text-xs">
          <AnimatedShinyText>{t.openToWork}</AnimatedShinyText>
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2 pt-1">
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
  );
}
