import { toResult } from "@/server/admin/sdk";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/action-button";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { EntityForm } from "@/components/admin/entity-form";
import { LocaleTabs, langOf, PageHeader } from "@/components/admin/page-header";
import { CrumbTitle } from "@/components/admin/shell/breadcrumb";
import { deleteArticle, saveArticle, unpublishArticle } from "@/server/admin/actions";
import { articleFields } from "@/server/admin/article-fields";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import { Page } from "@/components/admin/layout/page";

export const metadata = { title: "Edit article" };

async function update(id: string, lang: string, v: Record<string, unknown>) {
  "use server";
  return saveArticle(id, { ...v, locale: lang });
}

export default async function EditArticle(props: PageProps<"/articles/[id]">) {
  const [{ id }, sp] = await Promise.all([props.params, props.searchParams]);
  const lang = langOf(sp);
  const api = sdk.admin((await requireOwner()).owner);
  const r = await toResult(() => api.articles.get(id, lang));
  if (!r.ok) notFound();
  const a = r.data;
  return (
    <Page width="narrow">
      {a.title && <CrumbTitle title={a.title} lang={a.locale} />}
      <PageHeader
        title="Edit article"
        back={{ href: "/articles", label: "Articles" }}
        description="Published changes show on the blog once you save."
        actions={
          <>
            {a.status !== "draft" && a.locale === lang && (
              <ActionButton action={unpublishArticle.bind(null, id, lang)}>Unpublish</ActionButton>
            )}
            {a.status === "published" && a.locale === lang && (
              <a className="text-sm underline self-center" href={`/blog/${a.slug}`}>
                View
              </a>
            )}
            <ConfirmButton label="Delete" action={deleteArticle.bind(null, id)} after="/articles" />
          </>
        }
      />
      <LocaleTabs href={`/articles/${id}`} current={lang} />
      <EntityForm
        key={lang}
        fields={articleFields()}
        initial={{
          ...a,
          publishAt: a.status === "scheduled" ? a.publishedAt : null,
          status: a.locale === lang ? a.status : "draft",
        }}
        action={update.bind(null, id, lang)}
      />
    </Page>
  );
}
