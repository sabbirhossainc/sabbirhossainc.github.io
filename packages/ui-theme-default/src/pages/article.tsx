import type { ArticlePageVM } from "@portfolio/contracts";
import { Badge } from "@portfolio/ui/components/badge";
import { ScrollProgress } from "@portfolio/ui/components/scroll-progress";
import Link from "next/link";
import { RenderedHtml } from "../primitives/markdown";
import { PageFrame, Toc } from "../primitives/page";
import { ShareLinks } from "./share-links";

export function ArticlePage({ vm }: { vm: ArticlePageVM }) {
  const a = vm.article;
  return (
    <>
      <ScrollProgress className="top-14 h-0.5 from-primary via-primary to-highlight" />
      <PageFrame
        title={a.title}
        back={{ href: vm.backHref, label: "Back to blog" }}
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <time dateTime={a.dateIso}>{a.date}</time>
            {a.readingMin > 0 ? <span>· {a.readingMin} min read</span> : null}
            {a.tags.map((t) => (
              <Badge key={t} variant="outline">
                {t}
              </Badge>
            ))}
          </div>
        }
        aside={<Toc items={vm.toc} />}
      >
        {vm.fallback ? (
          <p lang="en" className="mb-6 rounded-md bg-muted p-3 text-sm">
            This post isn&apos;t translated yet, so it is shown in English.
          </p>
        ) : null}
        <article lang={vm.fallback ? "en" : undefined}>
          <RenderedHtml html={vm.bodyHtml} />
        </article>
        <footer className="mt-12 flex flex-col gap-6 border-t pt-6">
          <ShareLinks links={vm.share} />
          <nav aria-label="More posts" className="flex flex-wrap justify-between gap-4 text-sm">
            {vm.newer ? (
              <Link href={vm.newer.href} className="hover:text-primary">
                ← {vm.newer.label}
              </Link>
            ) : (
              <span />
            )}
            {vm.older ? (
              <Link href={vm.older.href} className="hover:text-primary">
                {vm.older.label} →
              </Link>
            ) : null}
          </nav>
        </footer>
      </PageFrame>
    </>
  );
}
