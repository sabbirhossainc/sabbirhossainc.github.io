import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Audit log" };
const PER = 50;

export default async function Audit(props: PageProps<"/admin/audit">) {
  const sp = await props.searchParams;
  const p = Math.max(0, Number(sp.page ?? 0) || 0);
  const api = sdk.admin((await requireOwner()).owner);
  const page = await api.audit.list({ limit: PER, offset: p * PER });
  return (
    <>
      <PageHeader title="Audit log" description="Every change made in the admin, newest first." />
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2">When (UTC)</th>
            <th>Action</th>
            <th>Item</th>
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
      <nav className="mt-4 flex gap-4 text-sm" aria-label="Pages">
        {p > 0 && (
          <Link className="underline" href={`/admin/audit?page=${p - 1}`}>
            ← Newer
          </Link>
        )}
        {(p + 1) * PER < page.total && (
          <Link className="underline" href={`/admin/audit?page=${p + 1}`}>
            Older →
          </Link>
        )}
      </nav>
    </>
  );
}
