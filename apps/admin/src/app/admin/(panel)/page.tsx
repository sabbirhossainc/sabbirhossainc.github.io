import { Button } from "@portfolio/ui/components/button";
import { Skeleton } from "@portfolio/ui/components/skeleton";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { markSkimmedAction } from "@/server/admin/translation-actions";
import { coverage, STATUS_LABEL, type TranslationStatus } from "@/server/admin/translation";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Dashboard" };

export default function Dashboard() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Latest activity. Full numbers are under Analytics."
      />
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardBody />
      </Suspense>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-[84px] rounded-lg" />
        ))}
      </div>
      <Skeleton className="mb-8 h-36 rounded-lg" />
      <Skeleton className="h-40 rounded-lg" />
    </div>
  );
}

async function DashboardBody() {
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
  const bn = await coverage();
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
          // A link can't wrap dt/dd (axe: definition-list), so the label is the
          // link and its ::after covers the card to keep the whole card clickable.
          <div key={s.label} className="relative rounded-lg border p-4 hover:bg-muted">
            <dt className="text-xs text-muted-foreground">
              <Link href={s.href} className="after:absolute after:inset-0">
                {s.label}
              </Link>
            </dt>
            <dd className="font-heading text-2xl font-semibold tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="bn-cov" className="mb-8 rounded-lg border p-4">
        <h2 id="bn-cov" className="mb-1 font-semibold">
          Bangla coverage: {bn.percentDone}% done
        </h2>
        <p className="mb-3 text-sm text-muted-foreground">
          {bn.total} translatable items. Done means you have skimmed it.
        </p>
        <ul className="mb-3 flex flex-wrap gap-2 text-sm">
          {(Object.keys(STATUS_LABEL) as TranslationStatus[]).map((k) => (
            <li key={k} className="rounded-full border px-3 py-0.5">
              {STATUS_LABEL[k]}: <span className="tabular-nums">{bn.counts[k]}</span>
            </li>
          ))}
        </ul>
        {bn.skimmed ? null : (
          <form action={markSkimmedAction}>
            <Button type="submit" variant="outline" size="sm">
              I have skimmed the Bangla
            </Button>
          </form>
        )}
      </section>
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
