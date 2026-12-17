import { SettingSchemas } from "@/server/admin/sdk";
import { EntityForm } from "@/components/admin/entity-form";
import { PageHeader } from "@/components/admin/page-header";
import { saveSetting } from "@/server/admin/actions";
import { fieldsFromSchema } from "@/server/admin/form-spec";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Settings" };

async function saveSeo(v: Record<string, unknown>) {
  "use server";
  return saveSetting("seo.defaults", v);
}

export default async function Settings() {
  const api = sdk.admin((await requireOwner()).owner);
  // The public theme and colour scheme are chosen in the public site's code,
  // not here (split-admin-app, D4).
  const seo = await api.settings.get("seo.defaults");
  return (
    <>
      <PageHeader title="Settings" />
      <section className="grid gap-3" aria-labelledby="seo-h">
        <h2 id="seo-h" className="font-semibold">
          SEO defaults
        </h2>
        <EntityForm
          fields={fieldsFromSchema(SettingSchemas["seo.defaults"])}
          initial={seo ?? {}}
          action={saveSeo}
        />
      </section>
    </>
  );
}
