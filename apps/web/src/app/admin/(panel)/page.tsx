import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const api = sdk.admin((await requireOwner()).owner);
  const [unread, articles, projects, sections, flags, audit] = await Promise.all([
    api.inbox.unreadCount(),
    api.articles.list("en"),
    api.projects.list("en"),
    api.sections.list("/"),
    api.flags.list(),
    api.audit.list({ limit: 8 }),
  ]);
  const stats = [
    { label: "New messages", value: unread, href: "/admin/inbox" },
    {
      label: "Draft posts",
      value: articles.filter((a) => a.status !== "published").length,
      href: "/admin/articles",
    },
    { label: "Projects", value: projects.length, href: "/admin/projects" },
    {
      label: "Hidden home sections",
      value: sections.filter((s) => !s.visible).length,
      href: "/admin/sections",
    },
    {
      label: "Live pages",
      value: flags.filter((f) => f.key.startsWith("page.") && f.state === "live").length,
      href: "/admin/flags",
    },
  ];
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Visitor analytics join this page with the analytics phase."
      />
      <dl className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-lg border p-4 hover:bg-muted">
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className="font-heading text-2xl font-semibold tabular-nums">{s.value}</dd>
          </Link>
        ))}
      </dl>
      <h2 className="mb-2 font-semibold">Recent changes</h2>
      {audit.items.length ? (
        <ul className="grid gap-1 text-sm">
          {audit.items.map((a) => (
            <li key={a.id} className="flex gap-3">
              <time
                className="w-40 shrink-0 text-muted-foreground tabular-nums"
                dateTime={a.at.toISOString()}
              >
                {a.at.toISOString().replace("T", " ").slice(0, 16)}
              </time>
              <span>{a.action}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No changes yet.</p>
      )}
      <p className="mt-2 text-sm">
        <Link href="/admin/audit" className="underline-offset-4 hover:underline">
          Full audit log →
        </Link>
      </p>
    </>
  );
}
