import type { HeroVM, ProfilesVM } from "@portfolio/contracts";
import { AnimatedShinyText } from "@portfolio/ui/components/animated-shiny-text";
import { Avatar, AvatarFallback, AvatarImage } from "@portfolio/ui/components/avatar";
import { BorderBeam } from "@portfolio/ui/components/border-beam";
import { Button } from "@portfolio/ui/components/button";
import { MapPin } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@portfolio/contracts";
import { PageTitle } from "../primitives/section";
import { ui } from "../strings";
import { Profiles } from "./profiles";

const initials = (name: string) =>
  name
    .replace(/^Md\.\s*/, "")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

/** The top band: who, what role, where now and the two actions; the photo on the right. */
export function Hero({
  vm,
  locale,
  profiles,
}: {
  vm: HeroVM;
  title: string | null;
  locale: Locale;
  profiles?: ProfilesVM;
}) {
  const t = ui(locale);
  return (
    <div
      lang={vm.lang}
      className="flex flex-col-reverse gap-6 sm:flex-row sm:items-center sm:justify-between sm:gap-10"
    >
      <div className="flex flex-col gap-4">
        <PageTitle>{vm.name}</PageTitle>
        <p className="w-fit font-heading text-lg font-semibold text-brand-gradient">
          {vm.headline}
          {vm.company ? <span className="text-foreground">{t.atCompany(vm.company)}</span> : null}
        </p>
        <p className="max-w-[52ch] text-muted-foreground">{vm.tagline}</p>
        <p className="font-mono text-sm">{vm.stackLine}</p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin aria-hidden className="size-3.5" />
          {vm.location}
        </p>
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
      {vm.avatar || vm.openToWork || profiles?.links.length ? (
        <div className="flex shrink-0 flex-col items-center gap-3">
          {vm.avatar ? (
            <Avatar className="size-36 shrink-0 border-2 border-primary/40 shadow-sm sm:size-48 lg:size-64">
              <AvatarImage
                className="object-cover object-center"
                src={vm.avatar.src}
                alt={vm.avatar.alt}
              />
              <AvatarFallback>{initials(vm.name)}</AvatarFallback>
              <BorderBeam size={80} duration={9} borderWidth={2} inset={3} />
            </Avatar>
          ) : null}
          {profiles?.links.length ? (
            <Profiles vm={profiles} title={null} locale={locale} className="justify-center" />
          ) : null}
          {vm.openToWork ? (
            // Frosted pill with a live ping dot. Green is the universal "available"
            // signal, outside the brand palette on purpose; the ping only runs when
            // motion is allowed.
            <p className="inline-flex w-fit items-center gap-2 rounded-full border bg-surface-glass px-3 py-1 text-xs shadow-sm backdrop-blur-md">
              <span aria-hidden className="relative flex size-2 shrink-0">
                <span className="absolute inline-flex size-full rounded-full bg-emerald-500 opacity-75 motion-safe:animate-ping" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              <AnimatedShinyText className="mx-0">{t.openToWork}</AnimatedShinyText>
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
