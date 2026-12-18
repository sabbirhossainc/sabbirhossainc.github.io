import { EntityForm } from "@/components/admin/entity-form";
import { langOf, PageHeader } from "@/components/admin/page-header";
import { saveArticle } from "@/server/admin/actions";
import { articleFields } from "@/server/admin/article-fields";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "New article" };

async function create(lang: string, v: Record<string, unknown>) {
  "use server";
  return saveArticle(null, { ...v, locale: lang });
}

export default async function NewArticle(props: PageProps<"/admin/articles/new">) {
  await requireOwner();
  const lang = langOf(await props.searchParams);
  return (
    <>
      <PageHeader title="New article" back={{ href: "/admin/articles", label: "Articles" }} />
      <EntityForm
        fields={articleFields()}
        initial={{ status: "draft" }}
        action={create.bind(null, lang)}
        after={`/admin/articles/{id}?lang=${lang}`}
        submitLabel="Create"
      />
    </>
  );
}
