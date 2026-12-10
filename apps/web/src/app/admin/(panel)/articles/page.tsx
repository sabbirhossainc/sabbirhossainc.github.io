import { Button } from "@portfolio/ui/components/button";
import Link from "next/link";
import { LocaleTabs, langOf, PageHeader } from "@/components/admin/page-header";
import { SortableList } from "@/components/admin/sortable-list";
import { STATUS_LABEL, statusesFor } from "@/server/admin/translation";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Articles" };

export default async function Articles(props: PageProps<"/admin/articles">) {
  const lang = langOf(await props.searchParams);
  const api = sdk.admin((await requireOwner()).owner);
  const rows = await api.articles.list(lang);
  const status = lang === "bn" ? await statusesFor("articles") : null;
  return (
    <>
      <PageHeader
        title="Articles"
        actions={
          <Button asChild>
            <Link href={`/admin/articles/new?lang=${lang}`}>New article</Link>
          </Button>
        }
      />
      <LocaleTabs href="/admin/articles" current={lang} />
      <SortableList
        key={`${lang}${rows.map((r) => `${r.id}${r.visible}`).join()}`}
        list="article"
        caption="Articles"
        sortable={false}
        headers={["Title", "Status", "Published", "Source"]}
        rows={rows.map((a) => ({
          id: a.id,
          visible: a.visible,
          href: `/admin/articles/${a.id}?lang=${lang}`,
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
