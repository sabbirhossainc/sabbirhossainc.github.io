import type { ArticleCardVM, TalkVM, VideoVM } from "@portfolio/contracts";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { TalkList, VideoList } from "../primitives/lists";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";
import type { Locale } from "@portfolio/contracts";
import { ui } from "../strings";
import { ArticleList } from "./article-list";

function More({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
    >
      {children} <ArrowRight aria-hidden className="size-3.5" />
    </Link>
  );
}

/** Home blocks that stay off until the owner switches them on (D23). */
export function VideosEn({
  vm,
  title,
  locale,
}: {
  vm: VideoVM[];
  title: string | null;
  locale: Locale;
}) {
  return (
    <Section id="videos" title={title ?? ui(locale).sectionVideos}>
      <Reveal>
        <VideoList videos={vm} />
      </Reveal>
    </Section>
  );
}

export function VideosBn({
  vm,
  title,
  locale,
}: {
  vm: VideoVM[];
  title: string | null;
  locale: Locale;
}) {
  return (
    <Section id="videos-bn" title={title ?? ui(locale).sectionVideosBn}>
      <Reveal>
        <VideoList videos={vm} />
      </Reveal>
    </Section>
  );
}

export function ExternalArticles({
  vm,
  title,
  locale,
}: {
  vm: ArticleCardVM[];
  title: string | null;
  locale: Locale;
}) {
  return (
    <Section id="articles" title={title ?? ui(locale).sectionArticles}>
      <Reveal>
        <ArticleList posts={vm} locale={locale} />
      </Reveal>
    </Section>
  );
}

export function LatestTalks({
  vm,
  title,
  locale,
}: {
  vm: TalkVM[];
  title: string | null;
  locale: Locale;
}) {
  const t = ui(locale);
  return (
    <Section id="talks" title={title ?? t.sectionTalks}>
      <Reveal>
        <TalkList talks={vm} locale={locale} />
      </Reveal>
      <More href={locale === "bn" ? "/bn/talks" : "/talks"}>{t.allTalks}</More>
    </Section>
  );
}
