import type { Locale, ProjectCardVM } from "@portfolio/contracts";
import { Badge } from "@portfolio/ui/components/badge";
import { MagicCard } from "@portfolio/ui/components/magic-card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@portfolio/ui/components/tooltip";
import { cn } from "@portfolio/ui/lib/utils";
import { ArrowUpRight, Lock } from "lucide-react";
import Link from "next/link";
import { external } from "../primitives/external";
import { SocialIcon } from "../primitives/social-icon";
import { ui } from "../strings";

/**
 * Featured grid, sized by the space it is given rather than the viewport: one
 * card per row until the box reaches 56rem, then two large tiles over three
 * small ones. The home page's 640px column therefore always stacks.
 */
export const bentoGrid = "grid grid-cols-1 gap-4 @4xl:grid-cols-6";

export function bentoSpan(size: ProjectCardVM["size"]) {
  return size === "large" ? "@4xl:col-span-3" : "@4xl:col-span-2";
}

/** Live link with the wake-up badge beside it when the project has a note (D54). */
export function ProjectLinks({
  liveUrl,
  source,
  note,
  noteLabel,
  title,
  locale,
}: Pick<ProjectCardVM, "liveUrl" | "source" | "note" | "noteLabel" | "title"> & {
  locale: Locale;
}) {
  const t = ui(locale);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
      {liveUrl ? (
        <a
          href={liveUrl}
          {...external}
          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
        >
          {t.live}
          <span className="sr-only">{t.demoOf(title)}</span>
          <ArrowUpRight aria-hidden className="size-3.5" />
        </a>
      ) : null}
      {note && noteLabel ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" className="cursor-help">
              <Badge variant="outline" className="border-highlight/70">
                {noteLabel}
              </Badge>
            </button>
          </TooltipTrigger>
          <TooltipContent>{note}</TooltipContent>
        </Tooltip>
      ) : null}
      {source?.kind === "public" ? (
        <a
          href={source.url}
          {...external}
          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
        >
          <SocialIcon platform="github" className="size-3.5" />
          {t.source}
          <span className="sr-only">{t.sourceOf(title)}</span>
        </a>
      ) : null}
      {source?.kind === "private" ? (
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <Lock aria-hidden className="size-3.5" />
          {t.privateRepo}
        </span>
      ) : null}
    </div>
  );
}

/** Bento tile: Magic Card glow, Safari-style frame, title, stack and links. */
export function ProjectCard({
  vm,
  locale,
  className,
}: {
  vm: ProjectCardVM;
  locale: Locale;
  className?: string;
}) {
  const t = ui(locale);
  const large = vm.size === "large";
  return (
    <MagicCard
      className={cn("glass-card rounded-xl", className)}
      gradientSize={220}
      gradientFrom="var(--brand-from)"
      gradientTo="var(--brand-to)"
      gradientColor="var(--brand-glow)"
    >
      <article lang={vm.lang} className="flex h-full flex-col gap-3 p-4">
        <div
          className={cn(
            "overflow-hidden rounded-md border bg-muted",
            large ? "aspect-[16/10]" : "aspect-[16/9]",
          )}
        >
          <div className="flex h-5 items-center gap-1 border-b bg-background/60 px-2" aria-hidden>
            <span className="size-1.5 rounded-full bg-muted-foreground/40" />
            <span className="size-1.5 rounded-full bg-muted-foreground/40" />
            <span className="size-1.5 rounded-full bg-muted-foreground/40" />
          </div>
          {vm.cover ? (
            <img
              src={vm.cover.src}
              alt={vm.cover.alt}
              width={vm.cover.width ?? undefined}
              height={vm.cover.height ?? undefined}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--primary)_22%,transparent),transparent_60%)] p-4 text-center font-heading text-sm text-muted-foreground">
              {vm.title}
            </div>
          )}
        </div>
        <h3 className="font-heading text-base font-semibold leading-6">
          <Link href={vm.href} className="hover:text-primary">
            {vm.title}
          </Link>
        </h3>
        <p className="text-sm text-muted-foreground">{vm.summary}</p>
        {vm.stack.length > 0 ? (
          <ul aria-label={t.builtWith} className="flex flex-wrap gap-1.5">
            {vm.stack.slice(0, large ? 6 : 4).map((s) => (
              <li key={s}>
                <Badge variant="secondary">{s}</Badge>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-auto pt-1">
          <ProjectLinks {...vm} locale={locale} />
        </div>
      </article>
    </MagicCard>
  );
}
