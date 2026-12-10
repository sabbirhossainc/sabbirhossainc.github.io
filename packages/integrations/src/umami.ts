import {
  DomainError,
  type AnalyticsProvider,
  type Dimension,
  type Point,
  type Range,
  type Ranked,
} from "@portfolio/portfolio-sdk";
import type { Fetch } from "./http";

export interface UmamiConfig {
  baseUrl: string;
  websiteId: string;
  username: string;
  password: string;
}

const TYPE: Record<Dimension, string> = {
  path: "path",
  referrer: "referrer",
  country: "country",
  device: "device",
  locale: "language",
};

/**
 * Umami at stats.sabbirhossain.dev, read through its API with a dedicated
 * user. The token comes from /api/auth/login, is cached, and is refreshed once
 * on a 401 (D52).
 */
export class UmamiAnalytics implements AnalyticsProvider {
  readonly id = "umami" as const;
  private token: string | null = null;
  constructor(
    private c: UmamiConfig,
    private f: Fetch = fetch,
  ) {}

  private async login() {
    const res = await this.f(`${this.c.baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: this.c.username, password: this.c.password }),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);
    if (!res?.ok) throw new DomainError("CONFLICT", "Umami sign-in failed. Check the API user.");
    this.token = ((await res.json()) as { token: string }).token;
  }

  private async get<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
    const qs = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)] as [string, string]),
    );
    const url = `${this.c.baseUrl}/api/websites/${this.c.websiteId}${path}?${qs}`;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!this.token) await this.login();
      const res = await this.f(url, {
        headers: { Authorization: `Bearer ${this.token}` },
        signal: AbortSignal.timeout(10_000),
      }).catch(() => null);
      if (!res) throw new DomainError("CONFLICT", "Umami did not answer.");
      if (res.status === 401 && attempt === 0) {
        this.token = null;
        continue;
      }
      if (!res.ok) throw new DomainError("CONFLICT", `Umami returned an error (${res.status}).`);
      return (await res.json()) as T;
    }
    throw new DomainError("CONFLICT", "Umami refused the API user.");
  }

  private q = (r: Range) => ({ startAt: r.from.getTime(), endAt: r.to.getTime(), timezone: r.tz });

  async summary(r: Range) {
    const s = await this.get<Record<string, number | { value: number }>>("/stats", this.q(r));
    const n = (v: number | { value: number } | undefined) =>
      typeof v === "object" ? v.value : (v ?? 0);
    return { views: n(s.pageviews), visitors: n(s.visitors) };
  }

  async series(r: Range, unit: "hour" | "day"): Promise<Point[]> {
    const s = await this.get<{
      pageviews: { x: string; y: number }[];
      sessions: { x: string; y: number }[];
    }>("/pageviews", { ...this.q(r), unit });
    const visitors = new Map(s.sessions.map((p) => [p.x, p.y]));
    return s.pageviews.map((p) => ({ t: p.x, views: p.y, visitors: visitors.get(p.x) ?? 0 }));
  }

  async top(r: Range, by: Dimension, limit: number): Promise<Ranked[]> {
    const rows = await this.get<{ x: string | null; y: number }[]>("/metrics", {
      ...this.q(r),
      type: TYPE[by],
      limit,
    });
    return rows.map((x) => ({ key: x.x || "(direct)", value: x.y }));
  }

  async activeNow() {
    const a = await this.get<{ visitors?: number } | { x: number }[]>("/active");
    return Array.isArray(a) ? (a[0]?.x ?? 0) : (a.visitors ?? 0);
  }
}
