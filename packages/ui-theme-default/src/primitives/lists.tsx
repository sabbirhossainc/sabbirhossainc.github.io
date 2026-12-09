import type { TalkVM, VideoVM } from "@portfolio/contracts";
import { Badge } from "@portfolio/ui/components/badge";
import { ArrowUpRight, Play, Presentation } from "lucide-react";
import type { ReactNode } from "react";
import { external } from "./external";

/** An off-site title link with the arrow, used by every growth list. */
export function OutLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} {...external} className="inline-flex items-center gap-1 hover:text-primary">
      {children} <ArrowUpRight aria-hidden className="size-3.5 shrink-0" />
    </a>
  );
}

/** Video rows: title (opens the platform), date and platform. */
export function VideoList({ videos }: { videos: VideoVM[] }) {
  return (
    <ul className="flex flex-col divide-y">
      {videos.map((v) => (
        <li key={v.id} lang={v.locale} className="flex items-start gap-3 py-3 first:pt-0">
          <Play aria-hidden className="mt-1 size-4 shrink-0 text-primary" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="font-heading text-sm font-semibold leading-6">
              <OutLink href={v.href}>{v.title}</OutLink>
            </span>
            <span className="text-xs text-muted-foreground">
              {[v.date, v.platform].filter(Boolean).join(" · ")}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Talk rows: date, title, event and role, then slides and recording links. */
export function TalkList({ talks }: { talks: TalkVM[] }) {
  return (
    <ul className="flex flex-col divide-y">
      {talks.map((t) => (
        <li key={t.id} className="py-4 first:pt-0">
          <article className="flex flex-col gap-1.5">
            <p className="text-xs text-muted-foreground">
              <time dateTime={t.dateIso}>{t.date}</time> · {t.event}
            </p>
            <h3 className="font-heading text-base font-semibold leading-6">
              {t.href ? <OutLink href={t.href}>{t.title}</OutLink> : t.title}
            </h3>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <Badge variant="outline">{t.role}</Badge>
              {t.slides ? (
                <a
                  href={t.slides}
                  {...external}
                  className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary"
                >
                  <Presentation aria-hidden className="size-3.5" /> Slides
                </a>
              ) : null}
              {t.video ? (
                <a
                  href={t.video.href}
                  {...external}
                  className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary"
                >
                  <Play aria-hidden className="size-3.5" /> Recording
                </a>
              ) : null}
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
