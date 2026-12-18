import type { ComingSoonPageVM } from "@portfolio/contracts";
import { AnimatedShinyText } from "@portfolio/ui/components/animated-shiny-text";
import { FlickeringGrid } from "@portfolio/ui/components/flickering-grid";
import { Rss } from "lucide-react";
import Link from "next/link";
import { Container, PageTitle } from "../primitives/section";
import { ui } from "../strings";

/** The "coming soon" state of a flagged page: short, noindex, linked from the footer only. */
export function ComingSoonPage({ vm }: { vm: ComingSoonPageVM }) {
  const t = ui(vm.site.locale);
  return (
    <Container className="relative isolate overflow-hidden py-24 lg:py-32">
      <FlickeringGrid
        aria-hidden
        className="absolute inset-0 -z-10 [mask-image:radial-gradient(60%_60%_at_50%_40%,white,transparent)] motion-reduce:hidden"
        squareSize={4}
        gridGap={6}
        // A canvas can't read CSS variables: this mirrors the theme's --brand-from.
        color="#ff3333"
        maxOpacity={0.15}
        flickerChance={0.08}
      />
      <div className="mx-auto flex max-w-prose flex-col items-center gap-5 text-center">
        <AnimatedShinyText className="text-sm">{t.comingSoon}</AnimatedShinyText>
        <PageTitle>{vm.title}</PageTitle>
        <p className="text-muted-foreground">{vm.message}</p>
        <div className="flex flex-wrap justify-center gap-4 text-sm">
          {vm.links.map((l) => (
            <Link key={l.href} href={l.href} className="text-primary hover:underline">
              {l.label}
            </Link>
          ))}
          <a href={vm.rssHref} className="inline-flex items-center gap-1.5 hover:text-primary">
            <Rss aria-hidden className="size-3.5" /> {t.rss}
          </a>
        </div>
      </div>
    </Container>
  );
}
