import { Button } from "@portfolio/ui/components/button";
import { Skeleton } from "@portfolio/ui/components/skeleton";
import Link from "next/link";
import { Suspense } from "react";
import { LocaleTabs, langOf, PageHeader } from "@/components/admin/page-header";
import { SortableList } from "@/components/admin/sortable-list";
import { STATUS_LABEL, statusesFor } from "@/server/admin/translation";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import { Page } from "@/components/admin/layout/page";
import { EmptyState } from "@/components/admin/layout/states";

export const metadata = { title: "Articles" };

export default function Articles(props: PageProps<"/articles">) {
  return (
    <Page width="wide">
      <Suspense fallback={<ArticlesSkeleton />}>
        <ArticlesContent searchParams={props.searchParams} />
      </Suspense>
    </Page>
  );
}

async function ArticlesContent({ searchParams }: Pick<PageProps<"/articles">, "searchParams">) {
  const lang = langOf(await searchParams);
  const api = sdk.admin((await requireOwner()).owner);
  const rows = await api.articles.list(lang);
  const status = lang === "bn" ? await statusesFor("articles") : null;
  return (
    <>
      <PageHeader
        title="Articles"
        count={rows.length}
        description="Posts for the blog, drafts and scheduled ones included."
        actions={
          <Button asChild>
            <Link href={`/articles/new?lang=${lang}`}>New article</Link>
          </Button>
        }
      />
      <LocaleTabs href="/articles" current={lang} />
      <SortableList
        key={`${lang}${rows.map((r) => `${r.id}${r.visible}`).join()}`}
        list="article"
        caption="Articles"
        sortable={false}
        empty={
          <EmptyState
            title="No articles yet"
            action={
              <Button asChild variant="outline">
                <Link href={`/articles/new?lang=${lang}`}>New article</Link>
              </Button>
            }
          >
            Articles you write appear here. Publish one to show it on the blog.
          </EmptyState>
        }
        headers={["Title", "Status", "Published", "Source"]}
        rows={rows.map((a) => ({
          id: a.id,
          visible: a.visible,
          href: `/articles/${a.id}?lang=${lang}`,
          ...(status
            ? { note: STATUS_LABEL[status.get(a.id) ?? "missing"] }
            : a.fallback
              ? { note: "not translated yet" }
              : {}),
          cells: [
            a.title,
            a.status,
            a.publishedAt ? a.publishedAt.toISOString().slice(0, 10) : "—",
            a.source,
          ],
        }))}
      />
    </>
  );
}

function ArticlesSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading articles">
      <div className="mb-8 grid gap-2">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      <div className="grid gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10 rounded-md" />
        ))}
      </div>
    </div>
  );
}
