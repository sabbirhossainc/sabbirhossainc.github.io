import { Button } from "@portfolio/ui/components/button";
import { Skeleton } from "@portfolio/ui/components/skeleton";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { HeadlineChart } from "@/components/admin/dashboard/headline-chart";
import { RecentChangesList } from "@/components/admin/dashboard/recent-changes";
import { Page } from "@/components/admin/layout/page";
import { PageHeader } from "@/components/admin/layout/page-header";
import { RailWidget } from "@/components/admin/layout/rail";
import { SegmentedLinks } from "@/components/admin/layout/segmented";
import { StatTile, StatTiles } from "@/components/admin/layout/stat-tile";
import { ErrorState } from "@/components/admin/layout/states";
import { StatusCallout } from "@/components/admin/status";
import { type Change, type Period, parsePeriod, summarise } from "@/server/admin/dashboard";
import { loadHeadline } from "@/server/admin/dashboard-data";
import { markSkimmedAction } from "@/server/admin/translation-actions";
import { coverage, STATUS_LABEL, type TranslationStatus } from "@/server/admin/translation";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Dashboard" };

const nf = new Intl.NumberFormat("en");
const api = async () => sdk.admin((await requireOwner()).owner);

/**
 * The admin home (spec admin-dashboard, design D9): alerts, the visitors
 * headline, three summary cards, the site counters, and recent changes in the
 * rail. Every region loads on its own, so one slow or failing source never
 * holds up the rest.
 */
export default function Dashboard({ searchParams }: PageProps<"/">) {
  return (
    <Page
      width="two-column"
      rail={
        <Suspense fallback={<RailSkeleton />}>
          <RecentChanges />
        </Suspense>
      }
    >
      <PageHeader
        title="Dashboard"
        description="Recent traffic, what's waiting for you, and the latest changes."
      />
      <Suspense fallback={null}>
        <Alerts />
      </Suspense>
      <Suspense fallback={<HeadlineSkeleton />}>
        <HeadlineRegion searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<CardsSkeleton />}>
        <SummaryCards />
      </Suspense>
      <Suspense fallback={<TilesSkeleton />}>
        <SiteTiles />
      </Suspense>
    </Page>
  );
}

async function Alerts() {
  const tokens = await (await api()).integrations.list();
  const expiring = tokens.filter((t) => t.expiringSoon);
  if (!expiring.length) return null;
  return (
    <div className="mb-6 grid gap-2">
      {expiring.map((t) => (
        <StatusCallout key={t.provider} tone={t.daysLeft! < 0 ? "danger" : "warning"}>
          Your {t.provider === "vercel" ? "Vercel" : "Netlify"} token{" "}
          {t.daysLeft! < 0
            ? "has expired"
            : `expires in ${t.daysLeft} day${t.daysLeft === 1 ? "" : "s"}`}
          .{" "}
          <Link href="/integrations" className="underline underline-offset-4">
            Replace it
          </Link>
        </StatusCallout>
      ))}
    </div>
  );
}

function HeadlineFrame({ days, children }: { days: Period; children: ReactNode }) {
  return (
    <section
      aria-labelledby="visitors-h"
      className="mb-6 grid gap-4 rounded-md bg-card p-5 ring-1 ring-line"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="visitors-h" className="text-sm font-medium">
          Visitors
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedLinks
            label="Period"
            currentValue="true"
            current={String(days)}
            items={[7, 30].map((d) => ({
              value: String(d),
              label: `${d} days`,
              href: d === 7 ? "/" : `/?days=${d}`,
            }))}
          />
          <Link
            href={`/analytics?days=${days}`}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Open Analytics
          </Link>
        </div>
      </div>
      {children}
    </section>
  );
}

function ChangeNote({ change, days }: { change: Change | null; days: Period }) {
  if (!change) return <span className="text-sm text-muted-foreground">No earlier period yet</span>;
  const Icon =
    change.direction === "up"
      ? ArrowUpRight
      : change.direction === "down"
        ? ArrowDownRight
        : ArrowRight;
  return (
    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
      <Icon aria-hidden="true" className="size-3.5" />
      {change.direction === "flat"
        ? `Same as the previous ${days} days`
        : `${change.direction === "up" ? "Up" : "Down"} ${change.percent}% on the previous ${days} days`}
    </span>
  );
}

async function HeadlineRegion({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const days = parsePeriod((await searchParams).days);
  const a = await api();
  let data: Awaited<ReturnType<typeof loadHeadline>>;
  try {
    data = await loadHeadline(a, days);
  } catch (err) {
    // Let Next's own control flow (redirects, prerender bail-outs) through.
    unstable_rethrow(err);
    console.error("[admin] dashboard analytics failed", err);
    return (
      <HeadlineFrame days={days}>
        <ErrorState
          title="The visitor numbers couldn’t be loaded"
          retryHref={days === 7 ? "/" : `/?days=${days}`}
        >
          The analytics source didn’t answer. The rest of the dashboard is up to date.
        </ErrorState>
      </HeadlineFrame>
    );
  }
  const s = summarise({ ...data, days });
  return (
    <HeadlineFrame days={days}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span data-slot="headline-total" className="text-4xl font-medium tabular-nums">
          {nf.format(s.total)}
        </span>
        <ChangeNote change={s.change} days={days} />
      </div>
      <p id="visitors-summary" data-slot="chart-summary" hidden>
        {s.text}
      </p>
      <HeadlineChart series={data.series} summaryId="visitors-summary" days={days} />
    </HeadlineFrame>
  );
}

function SummaryCard({
  label,
  href,
  value,
  children,
  action,
}: {
  label: string;
  href: string;
  value: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      data-slot="summary-card"
      className="relative grid content-start gap-2 rounded-md bg-card p-4 ring-1 ring-line hover:bg-raised"
    >
      <h2 className="text-sm font-normal text-muted-foreground">
        <Link href={href} className="after:absolute after:inset-0 after:rounded-md">
          {label}
        </Link>
      </h2>
      <p data-slot="summary-value" className="text-2xl font-medium tabular-nums">
        {value}
      </p>
      {children}
      {action && <div className="relative z-10 mt-1">{action}</div>}
    </div>
  );
}

async function SummaryCards() {
  const a = await api();
  const [unread, articles, bn] = await Promise.all([
    a.inbox.unreadCount(),
    a.articles.list("en"),
    coverage(),
  ]);
  const unpublished = articles.filter((x) => x.status !== "published").length;
  return (
    <section aria-label="Waiting for you" className="mb-6 grid gap-3 md:grid-cols-3">
      <SummaryCard label="Unread messages" href="/inbox" value={unread}>
        <p className="text-sm text-muted-foreground">From the contact form.</p>
      </SummaryCard>
      <SummaryCard label="Unpublished articles" href="/articles" value={unpublished}>
        <p className="text-sm text-muted-foreground">Drafts and scheduled posts.</p>
      </SummaryCard>
      <SummaryCard
        label="Bangla coverage"
        href="/projects?lang=bn"
        value={`${bn.percentDone}%`}
        action={
          bn.skimmed ? null : (
            <form action={markSkimmedAction}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="h-auto! min-h-6 max-w-full py-1 text-left whitespace-normal"
              >
                I have skimmed the Bangla
              </Button>
            </form>
          )
        }
      >
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {(Object.keys(STATUS_LABEL) as TranslationStatus[]).map((k) => (
            <li key={k}>
              {STATUS_LABEL[k]} <span className="text-foreground tabular-nums">{bn.counts[k]}</span>
            </li>
          ))}
        </ul>
      </SummaryCard>
    </section>
  );
}

async function SiteTiles() {
  const a = await api();
  const [projects, sections, flags] = await Promise.all([
    a.projects.list("en"),
    a.sections.list("/"),
    a.flags.list(),
  ]);
  return (
    <StatTiles className="grid-cols-1 sm:grid-cols-3">
      <StatTile label="Projects" value={projects.length} href="/projects" />
      <StatTile
        label="Hidden home sections"
        value={sections.filter((s) => !s.visible).length}
        href="/sections"
      />
      <StatTile
        label="Live pages"
        value={flags.filter((f) => f.key.startsWith("page.") && f.state === "live").length}
        href="/flags"
      />
    </StatTiles>
  );
}

async function RecentChanges() {
  const audit = await (await api()).audit.list({ limit: 8 });
  return (
    <RailWidget title="Recent changes" more={{ href: "/audit", label: "Full audit log" }}>
      <RecentChangesList items={audit.items} />
    </RailWidget>
  );
}

function HeadlineSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading visitors"
      className="mb-6 grid gap-4 rounded-md p-5 ring-1 ring-line"
    >
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-10 w-28" />
      <Skeleton className="h-40" />
    </div>
  );
}

function CardsSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading summary"
      className="mb-6 grid gap-3 md:grid-cols-3"
    >
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-[120px] rounded-md" />
      ))}
    </div>
  );
}

function TilesSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading counters"
      className="grid gap-3 sm:grid-cols-3"
    >
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-[84px] rounded-md" />
      ))}
    </div>
  );
}

function RailSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading recent changes" className="grid gap-3">
      <Skeleton className="h-5 w-32" />
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-9" />
      ))}
    </div>
  );
}
