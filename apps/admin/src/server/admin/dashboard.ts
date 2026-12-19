/**
 * Pure helpers for the dashboard's headline (spec admin-dashboard, design D9):
 * the period from the URL, a full run of days for the chart, and the text
 * summary a screen reader reads in place of the chart.
 */

export type Period = 7 | 30;
export type DayPoint = { t: string; visitors: number };

const DAY = 86_400_000;

/** `?days=` as 7 or 30; anything else is the 7-day default. */
export function parsePeriod(raw: string | string[] | undefined): Period {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v === "30" ? 30 : 7;
}

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/** One point per UTC day, ending on `end`'s day; days without traffic are 0. */
export function fillDays(points: DayPoint[], end: Date, days: number): DayPoint[] {
  const byDay = new Map(points.map((p) => [p.t.slice(0, 10), p.visitors]));
  const last = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  return Array.from({ length: days }, (_, i) => {
    const t = isoDay(new Date(last - (days - 1 - i) * DAY));
    return { t, visitors: byDay.get(t) ?? 0 };
  });
}

const monthDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** "Dec 16" for "2026-12-16". */
export const dayLabel = (t: string) => monthDay.format(new Date(`${t.slice(0, 10)}T00:00:00Z`));

export type Change = { direction: "up" | "down" | "flat"; percent: number };

export interface Summary {
  total: number;
  busiest: DayPoint | null;
  /** Null when the previous period had no visitors to compare with. */
  change: Change | null;
  text: string;
}

/**
 * The headline's numbers and its text alternative. `total` is the period's
 * distinct visitors (not the sum of daily counts, which counts a returning
 * visitor once a day).
 */
export function summarise({
  series,
  total,
  previousTotal,
  days,
}: {
  series: DayPoint[];
  total: number;
  previousTotal: number;
  days: number;
}): Summary {
  const busiest = series.reduce<DayPoint | null>(
    (best, p) => (p.visitors > 0 && (!best || p.visitors > best.visitors) ? p : best),
    null,
  );
  let change: Change | null = null;
  if (previousTotal > 0) {
    const percent = Math.round(((total - previousTotal) / previousTotal) * 100);
    change =
      percent === 0
        ? { direction: "flat", percent: 0 }
        : { direction: percent > 0 ? "up" : "down", percent: Math.abs(percent) };
  }
  const parts = [
    total === 0
      ? `No visitors in ${days} days`
      : `${total} visitor${total === 1 ? "" : "s"} in ${days} days`,
  ];
  if (busiest) parts.push(`busiest ${dayLabel(busiest.t)} with ${busiest.visitors}`);
  if (change)
    parts.push(
      change.direction === "flat"
        ? `the same as the previous ${days} days`
        : `${change.direction} ${change.percent}% on the previous ${days} days`,
    );
  return { total, busiest, change, text: `${parts.join(", ")}.` };
}
