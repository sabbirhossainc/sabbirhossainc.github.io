import { SettingSchemas } from "@/server/admin/sdk";
import Link from "next/link";
import { EntityForm } from "@/components/admin/entity-form";
import { PageHeader } from "@/components/admin/page-header";
import { saveSetting } from "@/server/admin/actions";
import { fieldsFromSchema } from "@/server/admin/form-spec";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import { themes } from "@/themes/registry";

export const metadata = { title: "Settings" };

async function saveTheme(v: Record<string, unknown>) {
  "use server";
  return saveSetting("site.theme", v.theme);
}
async function saveScheme(v: Record<string, unknown>) {
  "use server";
  return saveSetting("theme.default", v.scheme);
}
async function saveSeo(v: Record<string, unknown>) {
  "use server";
  return saveSetting("seo.defaults", v);
}

export default async function Settings() {
  const api = sdk.admin((await requireOwner()).owner);
  const [theme, scheme, seo] = await Promise.all([
    api.settings.get("site.theme"),
    api.settings.get("theme.default"),
    api.settings.get("seo.defaults"),
  ]);
  const ids = themes.ids();
  return (
    <>
      <PageHeader title="Settings" />
      <section className="mb-10 grid gap-3" aria-labelledby="theme-h">
        <h2 id="theme-h" className="font-semibold">
          UI theme
        </h2>
        <p className="text-sm text-muted-foreground">
          The public site’s look (D62). Preview before switching:{" "}
          {ids.map((id) => (
            <Link key={id} className="underline" href={`/admin/preview?theme=${id}`}>
              {id}
            </Link>
          ))}
        </p>
        <EntityForm
          fields={[
            {
              name: "theme",
              label: "Active theme",
              kind: "select",
              required: true,
              nullable: false,
              options: ids.map((i) => ({ value: i, label: i })),
            },
          ]}
          initial={{ theme: theme ?? "default" }}
          action={saveTheme}
        />
      </section>
      <section className="mb-10 grid gap-3" aria-labelledby="scheme-h">
        <h2 id="scheme-h" className="font-semibold">
          Colour scheme default
        </h2>
        <EntityForm
          fields={[
            {
              name: "scheme",
              label: "Default",
              kind: "select",
              required: true,
              nullable: false,
              options: ["system", "light", "dark"].map((v) => ({ value: v, label: v })),
            },
          ]}
          initial={{ scheme: scheme ?? "system" }}
          action={saveScheme}
        />
      </section>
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
