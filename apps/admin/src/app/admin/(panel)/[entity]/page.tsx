import { Button } from "@portfolio/ui/components/button";
import type { Metadata } from "next";
import Link from "next/link";
import { cell, LocaleTabs, langOf, PageHeader } from "@/components/admin/page-header";
import { SortableList } from "@/components/admin/sortable-list";
import { entityApi, fieldsFor } from "@/server/admin/entities";
import { entityOr404, referencesFor } from "@/server/admin/load";
import { STATUS_LABEL, statusesFor, type TranslatableKind } from "@/server/admin/translation";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export async function generateMetadata(props: PageProps<"/admin/[entity]">): Promise<Metadata> {
  const { entity } = await props.params;
  return { title: entityOr404(entity).title };
}

export default async function EntityList(props: PageProps<"/admin/[entity]">) {
  const [{ entity: key }, sp] = await Promise.all([props.params, props.searchParams]);
  const e = entityOr404(key);
  const lang = langOf(sp);
  const api = sdk.admin((await requireOwner()).owner);
  const refs = await referencesFor(api, e, lang);
  const parentOptions = e.parent ? (refs[e.parent.field] ?? []) : [];
  const parentId = e.parent
    ? ((typeof sp.parent === "string" ? sp.parent : parentOptions[0]?.value) ?? null)
    : null;
  const rows = await entityApi(api, e).list(lang, parentId);
  const kind = (["experience", "projects", "education", "skill-groups"] as const).find(
    (k) => k === key,
  ) as TranslatableKind | undefined;
  const status = e.i18n && lang === "bn" && kind ? await statusesFor(kind) : null;
  const labels = Object.fromEntries(fieldsFor(e).map((f) => [f.name, f.label]));
  const refLabel = (name: string, v: unknown) =>
    refs[name]?.find((o) => o.value === v)?.label ?? cell(v);
  const q = (extra: Record<string, string>) =>
    new URLSearchParams({ ...(parentId ? { parent: parentId } : {}), ...extra }).toString();

  return (
    <>
      <PageHeader
        title={e.title}
        description="The eye shows or hides an item on the site; drag a row or use the arrows to reorder."
        actions={
          <Button asChild>
            <Link href={`/admin/${key}/new?${q({ lang })}`}>New {e.singular}</Link>
          </Button>
        }
      />
      {e.i18n && (
        <LocaleTabs href={`/admin/${key}${parentId ? `?parent=${parentId}` : ""}`} current={lang} />
      )}
      {e.parent && (
        <nav aria-label="Filter" className="mb-4 flex flex-wrap gap-2 text-sm">
          {parentOptions.map((o) => (
            <Link
              key={o.value}
              href={`/admin/${key}?parent=${o.value}`}
              aria-current={o.value === parentId ? "page" : undefined}
              className="rounded-full border px-3 py-0.5 aria-[current=page]:bg-muted aria-[current=page]:font-semibold"
            >
              {o.label}
            </Link>
          ))}
        </nav>
      )}
      <SortableList
        key={`${lang}-${parentId}-${rows.map((r) => `${r.id}${r.visible}`).join()}`}
        list={e.list}
        caption={e.title}
        sortable={e.sortable}
        headers={e.columns.map((c) => labels[c] ?? c)}
        rows={rows.map((r) => ({
          id: r.id,
          visible: r.visible,
          href: `/admin/${key}/${r.id}?${q({ lang })}`,
          ...(status
            ? { note: STATUS_LABEL[status.get(r.id) ?? "missing"] }
            : r.fallback
              ? { note: "not translated yet" }
              : {}),
          cells: e.columns.map((c) => refLabel(c, r[c])),
        }))}
      />
    </>
  );
}
