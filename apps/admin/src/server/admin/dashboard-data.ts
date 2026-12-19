import "server-only";
import type { sdk } from "@/server/container";
import { type DayPoint, fillDays, type Period } from "./dashboard";

type AdminApi = ReturnType<typeof sdk.admin>;

const DAY = 86_400_000;

export interface Headline {
  series: DayPoint[];
  total: number;
  previousTotal: number;
}

/**
 * The headline's data: this period's distinct visitors and daily series, and
 * the previous period's total for the change, read in parallel. Throws when
 * analytics fails, so the headline region alone shows its error state.
 *
 * E2E_BREAK_ANALYTICS (only with E2E=1) makes it fail on purpose, for the
 * outage test on the e2e "broken" server.
 */
export async function loadHeadline(api: AdminApi, days: Period, now = new Date()) {
  if (process.env.E2E === "1" && process.env.E2E_BREAK_ANALYTICS === "1")
    throw new Error("Analytics is switched off for this e2e server.");
  const from = new Date(now.getTime() - days * DAY);
  const before = new Date(from.getTime() - days * DAY);
  const [current, previous] = await Promise.all([
    api.analytics.dashboard("own", { from, to: now, tz: "UTC" }),
    api.analytics.dashboard("own", { from: before, to: from, tz: "UTC" }),
  ]);
  return {
    series: fillDays(
      current.series.map((p) => ({ t: p.t, visitors: p.visitors })),
      now,
      days,
    ),
    total: current.summary.visitors,
    previousTotal: previous.summary.visitors,
  } satisfies Headline;
}
