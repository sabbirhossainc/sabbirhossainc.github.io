import type { BlogPageVM } from "@portfolio/contracts";
import { Badge } from "@portfolio/ui/components/badge";
import { Rss } from "lucide-react";
import Link from "next/link";
import { PageFrame } from "../primitives/page";
import { ui } from "../strings";
import { ArticleList } from "../sections/article-list";

export function BlogPage({ vm }: { vm: BlogPageVM }) {
  const t = ui(vm.site.locale);
  return (
    <PageFrame
      title={vm.activeTag ? t.blogTag(vm.activeTag) : t.blog}
      lede={
        <a
          href={vm.rssHref}
          className="inline-flex items-center gap-1.5 text-sm hover:text-primary"
        >
          <Rss aria-hidden className="size-3.5" /> {t.rssFeed}
        </a>
      }
    >
      {vm.tags.length > 0 ? (
        <ul aria-label={t.tags} className="mb-8 flex flex-wrap gap-1.5">
          {vm.tags.map((t) => (
            <li key={t.href}>
              <Link href={t.href}>
                <Badge variant={vm.activeTag === t.label ? "default" : "outline"}>{t.label}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {vm.posts.length > 0 ? <ArticleList posts={vm.posts} locale={vm.site.locale} /> : null}
      {vm.emptyNote ? (
        <p className="mt-8 rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
          {vm.emptyNote}
        </p>
      ) : null}
    </PageFrame>
  );
}
