import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Analytics" };

const RANGES = [7, 30, 90] as const;
const SOURCES = [
  {
    id: "own" as const,
    label: "Own events",
    note: "No cookies, no IPs. Kept 90 days, then only daily totals.",
  },
  { id: "umami" as const, label: "Umami", note: "Self-hosted at stats.sabbirhossain.dev." },
];

const nf = new Intl.NumberFormat("en");

function Ranked({ title, rows }: { title: string; rows: { key: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section aria-label={title} className="rounded-lg border p-4">
      <h2 className="mb-2 font-semibold">{title}</h2>
      {rows.length ? (
        <ul className="grid gap-1.5 text-sm">
          {rows.map((r) => (
            <li key={r.key} className="grid gap-0.5">
              <div className="flex justify-between gap-3">
                <span className="truncate" title={r.key}>
                  {r.key}
                </span>
                <span className="tabular-nums">{nf.format(r.value)}</span>
              </div>
              <div aria-hidden className="h-1 rounded bg-muted">
                <div
                  className="h-1 rounded bg-primary"
                  style={{ width: `${(r.value / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Nothing yet.</p>
      )}
    </section>
  );
}

export default async function AnalyticsPage(props: PageProps<"/admin/analytics">) {
  const sp = await props.searchParams;
  const api = sdk.admin((await requireOwner()).owner);
  const available = api.analytics.sources();
  const source = sp.source === "umami" && available.includes("umami") ? "umami" : "own";
  const days = RANGES.find((d) => String(d) === sp.days) ?? 30;
  const to = new Date();
  const range = { from: new Date(to.getTime() - days * 86_400_000), to, tz: "UTC" };

  let data: Awaited<ReturnType<typeof api.analytics.dashboard>> | null = null;
  let problem = "";
  try {
    data = await api.analytics.dashboard(source, range);
  } catch (err) {
    problem = err instanceof Error ? err.message : "Analytics did not answer.";
  }
  const activity = await api.analytics.activity(range);
  const peak = Math.max(1, ...(data?.series.map((p) => p.views) ?? []));
  const href = (over: Record<string, string>) => {
    const q = new URLSearchParams({ source, days: String(days), ...over });
    return `/admin/analytics?${q}`;
  };

  return (
    <>
      <PageHeader title="Analytics" description={SOURCES.find((s) => s.id === source)?.note} />
      <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <nav aria-label="Source" className="flex gap-1">
          {SOURCES.filter((s) => available.includes(s.id)).map((s) => (
            <Link
              key={s.id}
              href={href({ source: s.id })}
              aria-current={s.id === source ? "true" : undefined}
              className="rounded-md border px-3 py-1 aria-[current=true]:bg-muted aria-[current=true]:font-semibold"
            >
              {s.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Range" className="flex gap-1">
          {RANGES.map((d) => (
            <Link
              key={d}
              href={href({ days: String(d) })}
              aria-current={d === days ? "true" : undefined}
              className="rounded-md border px-3 py-1 aria-[current=true]:bg-muted aria-[current=true]:font-semibold"
            >
              {d} days
            </Link>
          ))}
        </nav>
      </div>

      {problem && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          {problem}
        </p>
      )}
      {data && (
        <>
          <dl className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ["Views", data.summary.views],
              ["Visitors", data.summary.visitors],
              ["Online now", data.active],
              ["Blog reads", activity.read],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border p-4">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-heading text-2xl font-semibold tabular-nums">
                  {nf.format(value as number)}
                </dd>
              </div>
            ))}
          </dl>

          <section aria-label="Views per day" className="mb-6 rounded-lg border p-4">
            <h2 className="mb-3 font-semibold">Views per day</h2>
            {data.series.length ? (
              <div
                className="flex h-32 items-end gap-0.5"
                role="img"
                aria-label={`Daily views, peak ${peak}`}
              >
                {data.series.map((p) => (
                  <div
                    key={p.t}
                    title={`${p.t.slice(0, 10)}: ${p.views} views, ${p.visitors} visitors`}
                    className="min-w-0.5 flex-1 rounded-t bg-primary"
                    style={{ height: `${Math.max(2, (p.views / peak) * 100)}%` }}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No views in this range yet.</p>
            )}
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <Ranked title="Top pages" rows={data.pages} />
            <Ranked title="Where visitors come from" rows={data.referrers} />
            <Ranked title="Countries" rows={data.countries} />
            <Ranked title="Devices" rows={data.devices} />
          </div>
        </>
      )}

      <section aria-label="Activity" className="mt-6 rounded-lg border p-4">
        <h2 className="mb-2 font-semibold">Activity (own events only)</h2>
        <ul className="grid gap-1 text-sm sm:grid-cols-2">
          <li>
            Résumé downloads: <b className="tabular-nums">{activity.resume_download}</b>
          </li>
          <li>
            Contact messages sent: <b className="tabular-nums">{activity.contact_submit}</b>
          </li>
          <li>
            Outbound link clicks: <b className="tabular-nums">{activity.outbound}</b>
          </li>
          <li>
            Blog reads (20 s or more): <b className="tabular-nums">{activity.read}</b>
          </li>
        </ul>
      </section>
    </>
  );
}
