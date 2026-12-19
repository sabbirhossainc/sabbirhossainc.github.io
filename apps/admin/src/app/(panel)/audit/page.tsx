import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import { Page } from "@/components/admin/layout/page";
import { EmptyState } from "@/components/admin/layout/states";

export const metadata = { title: "Audit log" };
const PER = 50;

export default async function Audit(props: PageProps<"/audit">) {
  const sp = await props.searchParams;
  const p = Math.max(0, Number(sp.page ?? 0) || 0);
  const api = sdk.admin((await requireOwner()).owner);
  const page = await api.audit.list({ limit: PER, offset: p * PER });
  return (
    <Page width="wide">
      <PageHeader
        title="Audit log"
        count={page.total}
        description="Every change made in the admin, newest first."
      />
      {!page.items.length && (
        <EmptyState title="No changes yet">
          Each change you make in the admin is recorded here.
        </EmptyState>
      )}
      {page.items.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-2">
                    When (UTC)
                  </th>
                  <th scope="col">Action</th>
                  <th scope="col">Item</th>
                </tr>
              </thead>
              <tbody>
                {page.items.map((a) => (
                  <tr key={a.id} className="border-b">
                    <td className="py-1.5 tabular-nums">
                      {a.at.toISOString().replace("T", " ").slice(0, 19)}
                    </td>
                    <td>{a.action}</td>
                    <td className="font-mono text-xs">{a.entityId ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav className="mt-4 flex gap-4 text-sm" aria-label="Pages">
            {p > 0 && (
              <Link className="underline" href={`/audit?page=${p - 1}`}>
                ← Newer
              </Link>
            )}
            {(p + 1) * PER < page.total && (
              <Link className="underline" href={`/audit?page=${p + 1}`}>
                Older →
              </Link>
            )}
          </nav>
        </>
      )}
    </Page>
  );
}
