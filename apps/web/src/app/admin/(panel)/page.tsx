import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const api = sdk.admin((await requireOwner()).owner);
  const to = new Date();
  const week = { from: new Date(to.getTime() - 7 * 86_400_000), to, tz: "UTC" };
  const [unread, articles, projects, sections, flags, audit, visits, tokens] = await Promise.all([
    api.inbox.unreadCount(),
    api.articles.list("en"),
    api.projects.list("en"),
    api.sections.list("/"),
    api.flags.list(),
    api.audit.list({ limit: 8 }),
    api.analytics.dashboard("own", week).catch(() => null),
    api.integrations.list(),
  ]);
  const expiring = tokens.filter((t) => t.expiringSoon);
  const stats = [
    { label: "New messages", value: unread, href: "/admin/inbox" },
    {
      label: "Draft posts",
      value: articles.filter((a) => a.status !== "published").length,
      href: "/admin/articles",
    },
    {
      label: "Visitors, 7 days",
      value: visits?.summary.visitors ?? 0,
      href: "/admin/analytics?days=7",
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
        description="Latest activity. Full numbers are under Analytics."
      />
      {expiring.map((t) => (
        <p
          key={t.provider}
          role="alert"
          className="mb-4 rounded-md border border-destructive/50 p-3 text-sm text-destructive"
        >
          Your {t.provider === "vercel" ? "Vercel" : "Netlify"} token{" "}
          {t.daysLeft! < 0
            ? "has expired"
            : `expires in ${t.daysLeft} day${t.daysLeft === 1 ? "" : "s"}`}
          .{" "}
          <Link href="/admin/integrations" className="underline underline-offset-4">
            Replace it
          </Link>
        </p>
      ))}
      <dl className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-6">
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
