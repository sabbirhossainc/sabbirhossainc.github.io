import { toResult } from "@/server/admin/sdk";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { EntityForm } from "@/components/admin/entity-form";
import { recordName } from "@/components/admin/nav-model";
import { LocaleTabs, langOf, PageHeader } from "@/components/admin/page-header";
import { CrumbTitle } from "@/components/admin/shell/breadcrumb";
import { deleteEntity, saveEntity } from "@/server/admin/actions";
import { entityApi, fieldsFor } from "@/server/admin/entities";
import { entityOr404, referencesFor } from "@/server/admin/load";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import { Page } from "@/components/admin/layout/page";

export async function generateMetadata(props: PageProps<"/[entity]/[id]">): Promise<Metadata> {
  const { entity } = await props.params;
  return { title: `Edit ${entityOr404(entity).singular}` };
}

export default async function EditEntity(props: PageProps<"/[entity]/[id]">) {
  const [{ entity: key, id }, sp] = await Promise.all([props.params, props.searchParams]);
  const e = entityOr404(key);
  const lang = langOf(sp);
  const api = sdk.admin((await requireOwner()).owner);
  const [row, refs] = await Promise.all([
    toResult(() => entityApi(api, e).get(id, lang)),
    referencesFor(api, e, lang),
  ]);
  if (!row.ok) notFound();
  // A missing translation starts from the English text so it can be translated in place.
  const untranslated = e.i18n && row.data.locale !== lang;
  const name = recordName(row.data);
  return (
    <Page width="narrow">
      {name && <CrumbTitle title={name} lang={String(row.data.locale ?? lang)} />}
      <PageHeader
        title={`Edit ${e.singular}`}
        back={{ href: `/${key}`, label: e.title }}
        description="Changes show on the site once you save."
        actions={
          <ConfirmButton
            label="Delete"
            action={deleteEntity.bind(null, key, id)}
            after={`/${key}`}
          />
        }
      />
      {e.i18n && <LocaleTabs href={`/${key}/${id}`} current={lang} />}
      {untranslated && (
        <p className="mb-4 text-sm text-muted-foreground">
          No {lang === "bn" ? "Bangla" : "English"} text yet: the fields show the other language.
          Saving creates the {lang === "bn" ? "Bangla" : "English"} version.
        </p>
      )}
      <EntityForm
        key={lang}
        fields={fieldsFor(e)}
        initial={row.data}
        references={refs}
        action={saveEntity.bind(null, key, id, lang)}
      />
    </Page>
  );
}
