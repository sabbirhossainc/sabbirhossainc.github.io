import { DomainError } from "../domain/errors";
import type { Owner } from "../domain/owner";
import type { AnalyticsProvider, AnalyticsStore, EventSink, Hasher, Range } from "../ports/infra";
import { TrackEventInput } from "../schemas";
import type { Shared } from "./shared";

const BOT =
  /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|uptime|curl|wget|python-requests|axios|node-fetch/i;

export const RETAIN_DAYS = 90;

export interface RequestContext {
  ip: string;
  userAgent: string;
  country: string | null;
  /** Our own host, so internal referrers are dropped. */
  host: string;
}

export const deviceOf = (ua: string) =>
  /ipad|tablet/i.test(ua) ? "tablet" : /mobi|android|iphone/i.test(ua) ? "mobile" : "desktop";
export const browserOf = (ua: string) =>
  /edg\//i.test(ua)
    ? "Edge"
    : /firefox\//i.test(ua)
      ? "Firefox"
      : /chrome\//i.test(ua)
        ? "Chrome"
        : /safari\//i.test(ua)
          ? "Safari"
          : "Other";

/**
 * Own events (D50): no cookies, no IPs stored. The visitor hash uses a salt
 * that rotates daily, so a visitor can't be followed across days.
 */
export class AnalyticsService {
  constructor(
    private d: Pick<Shared, "clock"> & {
      sink: EventSink;
      store: AnalyticsStore;
      hasher: Hasher;
      secret: string;
      providers: AnalyticsProvider[];
    },
  ) {}

  /** Returns false when the event was dropped (bot, bad input). Never throws on bad input. */
  async track(raw: unknown, ctx: RequestContext): Promise<boolean> {
    if (!ctx.userAgent || BOT.test(ctx.userAgent)) return false;
    const parsed = TrackEventInput.safeParse(raw);
    if (!parsed.success) return false;
    const v = parsed.data;
    const at = this.d.clock.now();
    const day = at.toISOString().slice(0, 10);
    const salt = `${this.d.secret}:${day}`;
    let refHost: string | null = null;
    if (v.referrer) {
      try {
        const h = new URL(v.referrer).hostname;
        refHost = h === ctx.host ? null : h;
      } catch {
        refHost = null;
      }
    }
    const visitorHash = this.d.hasher.digest(`${ctx.ip}|${ctx.userAgent}`, salt);
    await this.d.sink.record({
      at,
      type: v.type,
      path: v.path.split("?")[0] ?? v.path,
      locale: v.locale,
      refHost,
      country: ctx.country,
      device: deviceOf(ctx.userAgent),
      browser: browserOf(ctx.userAgent),
      visitorHash,
      // Sessions: same visitor within a 30-minute bucket.
      sessionHash: this.d.hasher.digest(
        `${visitorHash}|${Math.floor(at.getTime() / 1_800_000)}`,
        salt,
      ),
    });
    return true;
  }

  provider(id: "own" | "umami"): AnalyticsProvider {
    const p = this.d.providers.find((x) => x.id === id);
    if (!p) throw new DomainError("NOT_FOUND", `Analytics source ${id} is not configured`);
    return p;
  }

  /** Which sources have an adapter, so the dashboard can show only working switches. */
  sources(): ("own" | "umami")[] {
    return this.d.providers.map((p) => p.id);
  }

  async dashboard(_owner: Owner, source: "own" | "umami", r: Range) {
    const p = this.provider(source);
    const [summary, series, pages, referrers, countries, devices, active] = await Promise.all([
      p.summary(r),
      p.series(r, "day"),
      p.top(r, "path", 10),
      p.top(r, "referrer", 10),
      p.top(r, "country", 8),
      p.top(r, "device", 5),
      p.activeNow(),
    ]);
    return { source, summary, series, pages, referrers, countries, devices, active };
  }

  /** Reads, résumé downloads, contact sends: only our own events know these. */
  activity(_owner: Owner, r: Range) {
    return this.d.store.activity(r);
  }

  /**
   * Nightly job: rolls up the last two UTC days (so a late event still lands),
   * then drops raw events older than 90 days (D50). Safe to run twice.
   */
  async maintenance(): Promise<{ days: string[]; rows: number; pruned: number }> {
    const now = this.d.clock.now();
    const days = [1, 2].map((n) =>
      new Date(now.getTime() - n * 86_400_000).toISOString().slice(0, 10),
    );
    let rows = 0;
    for (const day of days) rows += await this.d.store.rollup(day);
    const pruned = await this.d.store.prune(new Date(now.getTime() - RETAIN_DAYS * 86_400_000));
    return { days, rows, pruned };
  }
}
