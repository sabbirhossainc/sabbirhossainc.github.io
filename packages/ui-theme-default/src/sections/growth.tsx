import type { ArticleCardVM, TalkVM, VideoVM } from "@portfolio/contracts";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { TalkList, VideoList } from "../primitives/lists";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";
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
export function VideosEn({ vm, title }: { vm: VideoVM[]; title: string | null }) {
  return (
    <Section id="videos" title={title ?? "Latest videos"}>
      <Reveal>
        <VideoList videos={vm} />
      </Reveal>
    </Section>
  );
}

export function VideosBn({ vm, title }: { vm: VideoVM[]; title: string | null }) {
  return (
    <Section id="videos-bn" title={title ?? "Latest Bangla videos"}>
      <Reveal>
        <VideoList videos={vm} />
      </Reveal>
    </Section>
  );
}

export function ExternalArticles({ vm, title }: { vm: ArticleCardVM[]; title: string | null }) {
  return (
    <Section id="articles" title={title ?? "Elsewhere"}>
      <Reveal>
        <ArticleList posts={vm} />
      </Reveal>
    </Section>
  );
}

export function LatestTalks({ vm, title }: { vm: TalkVM[]; title: string | null }) {
  return (
    <Section id="talks" title={title ?? "Latest talks"}>
      <Reveal>
        <TalkList talks={vm} />
      </Reveal>
      <More href="/talks">All talks</More>
    </Section>
  );
}
