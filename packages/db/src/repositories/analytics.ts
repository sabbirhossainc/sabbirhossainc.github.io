import type {
  AnalyticsProvider,
  AnalyticsStore,
  Dimension,
  IntegrationTokenRepository,
  IntegrationTokenRow,
  Point,
  Range,
  Ranked,
  TrackedEvent,
} from "@portfolio/portfolio-sdk";
import { and, count, countDistinct, eq, gte, lt, lte, sql } from "drizzle-orm";
import type { Db } from "../client";
import * as s from "../schema";

const t = s.integrationToken;

export class DrizzleIntegrationTokenRepo implements IntegrationTokenRepository {
  constructor(private db: Db) {}

  private row(r: typeof t.$inferSelect): IntegrationTokenRow {
    return {
      id: r.id,
      provider: r.provider,
      tokenEnc: r.tokenEnc,
      last4: r.last4,
      scopeNote: r.scopeNote,
      expiresAt: r.expiresAt,
      lastUsedAt: r.lastUsedAt,
      createdAt: r.createdAt,
    };
  }
  async list() {
    return (await this.db.select().from(t)).map((r) => this.row(r));
  }
  async byProvider(provider: "vercel" | "netlify") {
    const [r] = await this.db.select().from(t).where(eq(t.provider, provider)).limit(1);
    return r ? this.row(r) : null;
  }
  async save(row: Omit<IntegrationTokenRow, "createdAt" | "lastUsedAt">) {
    await this.db.transaction(async (tx) => {
      await tx.delete(t).where(eq(t.provider, row.provider));
      await tx.insert(t).values({ ...row, lastUsedAt: null });
    });
  }
  async touch(id: string, at: Date) {
    await this.db.update(t).set({ lastUsedAt: at }).where(eq(t.id, id));
  }
  async remove(id: string) {
    await this.db.delete(t).where(eq(t.id, id));
  }
}

const e = s.analyticsEvent;
const dayOf = (col: typeof e.at) => sql<string>`strftime('%Y-%m-%d', ${col} / 1000, 'unixepoch')`;
const inRange = (r: Range) => and(gte(e.at, r.from), lte(e.at, r.to));

/** Nightly rollup and the 90-day prune (D50). Both are safe to repeat. */
export class DrizzleAnalyticsStore implements AnalyticsStore {
  constructor(private db: Db) {}

  async rollup(day: string) {
    const from = new Date(`${day}T00:00:00.000Z`);
    const to = new Date(from.getTime() + 86_400_000);
    return this.db.transaction(async (tx) => {
      const rows = await tx
        .select({
          path: e.path,
          views: sql<number>`sum(case when ${e.type} = 'pageview' then 1 else 0 end)`,
          reads: sql<number>`sum(case when ${e.type} = 'read' then 1 else 0 end)`,
          visitors: countDistinct(e.visitorHash),
        })
        .from(e)
        .where(and(gte(e.at, from), lt(e.at, to)))
        .groupBy(e.path);
      await tx.delete(s.analyticsDaily).where(eq(s.analyticsDaily.day, day));
      if (rows.length)
        await tx.insert(s.analyticsDaily).values(
          rows.map((r) => ({
            day,
            path: r.path,
            views: Number(r.views),
            reads: Number(r.reads),
            visitors: Number(r.visitors),
          })),
        );
      return rows.length;
    });
  }

  async prune(before: Date) {
    const gone = await this.db.delete(e).where(lt(e.at, before)).returning({ id: e.id });
    return gone.length;
  }

  async activity(r: Range) {
    const rows = await this.db
      .select({ type: e.type, n: count() })
      .from(e)
      .where(inRange(r))
      .groupBy(e.type);
    const out: Record<TrackedEvent["type"], number> = {
      pageview: 0,
      read: 0,
      contact_submit: 0,
      resume_download: 0,
      outbound: 0,
    };
    for (const row of rows) out[row.type] = row.n;
    return out;
  }
}

const DIM: Record<
  Dimension,
  typeof e.path | typeof e.refHost | typeof e.country | typeof e.device | typeof e.locale
> = {
  path: e.path,
  referrer: e.refHost,
  country: e.country,
  device: e.device,
  locale: e.locale,
};

/** Our own events as an AnalyticsProvider: pageviews only, no cookies, no IPs. */
export class DrizzleOwnAnalytics implements AnalyticsProvider {
  readonly id = "own" as const;
  constructor(
    private db: Db,
    private now: () => Date = () => new Date(),
  ) {}

  private views = (r: Range) => and(inRange(r), eq(e.type, "pageview"));

  async summary(r: Range) {
    const [row] = await this.db
      .select({ views: count(), visitors: countDistinct(e.visitorHash) })
      .from(e)
      .where(this.views(r));
    return { views: row?.views ?? 0, visitors: row?.visitors ?? 0 };
  }

  async series(r: Range, unit: "hour" | "day"): Promise<Point[]> {
    const bucket =
      unit === "hour"
        ? sql<string>`strftime('%Y-%m-%dT%H:00', ${e.at} / 1000, 'unixepoch')`
        : dayOf(e.at);
    const rows = await this.db
      .select({ t: bucket, views: count(), visitors: countDistinct(e.visitorHash) })
      .from(e)
      .where(this.views(r))
      .groupBy(bucket)
      .orderBy(bucket);
    return rows;
  }

  async top(r: Range, by: Dimension, limit: number): Promise<Ranked[]> {
    const col = DIM[by];
    const rows = await this.db
      .select({ key: col, value: count() })
      .from(e)
      .where(this.views(r))
      .groupBy(col)
      .orderBy(sql`count(*) desc`)
      .limit(limit);
    return rows.map((x) => ({ key: x.key ?? "(direct)", value: x.value }));
  }

  /** Visitors with a pageview in the last five minutes. */
  async activeNow() {
    const now = this.now();
    const [row] = await this.db
      .select({ n: countDistinct(e.visitorHash) })
      .from(e)
      .where(gte(e.at, new Date(now.getTime() - 5 * 60_000)));
    return row?.n ?? 0;
  }
}

/** The owner's stored (still encrypted) GitHub OAuth access token, for import and sync. */
export async function githubAccessTokenEnc(db: Db, githubId: string): Promise<string | null> {
  const [row] = await db
    .select({ token: s.account.accessToken })
    .from(s.account)
    .where(and(eq(s.account.providerId, "github"), eq(s.account.accountId, githubId)))
    .limit(1);
  return row?.token ?? null;
}
