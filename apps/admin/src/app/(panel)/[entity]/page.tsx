import { Button } from "@portfolio/ui/components/button";
import { Skeleton } from "@portfolio/ui/components/skeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cell, LocaleTabs, langOf, PageHeader } from "@/components/admin/page-header";
import { SortableList } from "@/components/admin/sortable-list";
import { entityApi, fieldsFor } from "@/server/admin/entities";
import { entityOr404, referencesFor } from "@/server/admin/load";
import { STATUS_LABEL, statusesFor, type TranslatableKind } from "@/server/admin/translation";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import { Page } from "@/components/admin/layout/page";
import { EmptyState } from "@/components/admin/layout/states";
import { SegmentedLinks } from "@/components/admin/layout/segmented";

export async function generateMetadata(props: PageProps<"/[entity]">): Promise<Metadata> {
  const { entity } = await props.params;
  return { title: entityOr404(entity).title };
}

export default function EntityList(props: PageProps<"/[entity]">) {
  return (
    <Page width="wide">
      <Suspense fallback={<EntityListSkeleton />}>
        <EntityListContent params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </Page>
  );
}

async function EntityListContent({
  params,
  searchParams,
}: Pick<PageProps<"/[entity]">, "params" | "searchParams">) {
  const [{ entity: key }, sp] = await Promise.all([params, searchParams]);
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
        count={rows.length}
        description="The eye shows or hides an item on the site; drag a row or use the arrows to reorder."
        actions={
          <Button asChild>
            <Link href={`/${key}/new?${q({ lang })}`}>New {e.singular}</Link>
          </Button>
        }
      />
      {e.i18n && (
        <LocaleTabs href={`/${key}${parentId ? `?parent=${parentId}` : ""}`} current={lang} />
      )}
      {e.parent && parentOptions.length > 0 && (
        <SegmentedLinks
          label="Filter"
          className="mb-4"
          current={parentId ?? ""}
          items={parentOptions.map((o) => ({
            value: o.value,
            label: o.label,
            href: `/${key}?parent=${o.value}`,
          }))}
        />
      )}
      <SortableList
        key={`${lang}-${parentId}-${rows.map((r) => `${r.id}${r.visible}`).join()}`}
        list={e.list}
        caption={e.title}
        sortable={e.sortable}
        empty={
          <EmptyState
            title={`No ${e.title.toLowerCase()} yet`}
            action={
              <Button asChild variant="outline">
                <Link href={`/${key}/new?${q({ lang })}`}>New {e.singular}</Link>
              </Button>
            }
          >
            Anything you add appears here, and on the site once shown.
          </EmptyState>
        }
        headers={e.columns.map((c) => labels[c] ?? c)}
        codeColumns={e.columns.flatMap((c, i) => (e.codeColumns?.includes(c) ? [i] : []))}
        rows={rows.map((r) => ({
          id: r.id,
          visible: r.visible,
          href: `/${key}/${r.id}?${q({ lang })}`,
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

function EntityListSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading list">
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
