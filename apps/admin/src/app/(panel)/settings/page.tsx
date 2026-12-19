import { SettingSchemas } from "@/server/admin/sdk";
import { EntityForm } from "@/components/admin/entity-form";
import { Page } from "@/components/admin/layout/page";
import { PageHeader } from "@/components/admin/layout/page-header";
import { SettingsCard } from "@/components/admin/layout/settings";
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
    <Page width="narrow">
      <PageHeader
        title="Settings"
        description="Defaults the public site uses where a page sets nothing of its own."
      />
      <SettingsCard title="SEO defaults">
        <div className="px-5 py-4">
          <EntityForm
            fields={fieldsFromSchema(SettingSchemas["seo.defaults"])}
            initial={seo ?? {}}
            action={saveSeo}
          />
        </div>
      </SettingsCard>
    </Page>
  );
}
