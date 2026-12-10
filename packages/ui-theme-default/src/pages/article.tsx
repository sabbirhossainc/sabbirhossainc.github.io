import type { ArticlePageVM } from "@portfolio/contracts";
import { Badge } from "@portfolio/ui/components/badge";
import { ScrollProgress } from "@portfolio/ui/components/scroll-progress";
import Link from "next/link";
import { RenderedHtml } from "../primitives/markdown";
import { PageFrame, Toc } from "../primitives/page";
import { ui, num } from "../strings";
import { ShareLinks } from "./share-links";

export function ArticlePage({ vm }: { vm: ArticlePageVM }) {
  const a = vm.article;
  const locale = vm.site.locale;
  const t = ui(locale);
  return (
    <>
      <ScrollProgress className="top-14 h-0.5 from-primary via-primary to-highlight" />
      <PageFrame
        title={a.title}
        back={{ href: vm.backHref, label: t.backToBlog }}
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <time dateTime={a.dateIso}>{a.date}</time>
            {a.readingMin > 0 ? <span>· {t.minRead(num(locale, a.readingMin))}</span> : null}
            {a.tags.map((t) => (
              <Badge key={t} variant="outline">
                {t}
              </Badge>
            ))}
          </div>
        }
        aside={<Toc items={vm.toc} locale={locale} />}
      >
        {vm.fallback ? (
          <p className="mb-6 rounded-md bg-muted p-3 text-sm">{t.fallbackPost}</p>
        ) : null}
        <article lang={vm.fallback ? "en" : undefined}>
          <RenderedHtml html={vm.bodyHtml} />
        </article>
        <footer className="mt-12 flex flex-col gap-6 border-t pt-6">
          <ShareLinks links={vm.share} locale={locale} />
          <nav aria-label={t.morePosts} className="flex flex-wrap justify-between gap-4 text-sm">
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
