import type { Metadata } from "next";
import { EntityForm } from "@/components/admin/entity-form";
import { langOf, PageHeader } from "@/components/admin/page-header";
import { saveEntity } from "@/server/admin/actions";
import { fieldsFor } from "@/server/admin/entities";
import { entityOr404, referencesFor } from "@/server/admin/load";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import { Page } from "@/components/admin/layout/page";

export async function generateMetadata(props: PageProps<"/[entity]/new">): Promise<Metadata> {
  const { entity } = await props.params;
  return { title: `New ${entityOr404(entity).singular}` };
}

export default async function NewEntity(props: PageProps<"/[entity]/new">) {
  const [{ entity: key }, sp] = await Promise.all([props.params, props.searchParams]);
  const e = entityOr404(key);
  const lang = langOf(sp);
  const api = sdk.admin((await requireOwner()).owner);
  const refs = await referencesFor(api, e, lang);
  const initial: Record<string, unknown> = {};
  if (e.parent)
    initial[e.parent.field] =
      typeof sp.parent === "string" ? sp.parent : refs[e.parent.field]?.[0]?.value;
  if (e.type === "project" && sp.manual)
    Object.assign(initial, { origin: "manual", repoPrivate: true });
  return (
    <Page width="narrow">
      <PageHeader
        title={`New ${e.singular}`}
        back={{ href: `/${key}`, label: e.title }}
        description={
          e.i18n
            ? `Written in ${lang === "bn" ? "Bangla" : "English"}; add the other language after saving.`
            : undefined
        }
      />
      <EntityForm
        fields={fieldsFor(e)}
        initial={initial}
        references={refs}
        action={saveEntity.bind(null, key, null, lang)}
        after={`/${key}/{id}?lang=${lang}`}
        submitLabel="Create"
      />
    </Page>
  );
}
