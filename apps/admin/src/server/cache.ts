import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import type { CacheInvalidator } from "@portfolio/portfolio-sdk";

/** The public /api/revalidate accepts at most this many tags per request. */
const MAX_TAGS = 50;

/** The public site couldn't be told to expire these tags, even after a retry. */
export class CacheRefreshFailed extends Error {
  constructor(
    readonly tags: string[],
    options?: { cause?: unknown },
  ) {
    super(`Public cache refresh failed for: ${tags.join(", ")}`, options);
    this.name = "CacheRefreshFailed";
  }
}

/**
 * Failed refreshes inside one admin action. The SDK invalidates after the
 * write has committed, so a failure here must not turn a saved change into an
 * error: inside a scope it is collected (and reported by the action wrapper,
 * server/admin/result.ts); outside one it is thrown.
 */
const scope = new AsyncLocalStorage<string[]>();

export async function collectRefreshFailures<T>(
  fn: () => Promise<T>,
): Promise<{ value: T; failedTags: string[] }> {
  const failedTags: string[] = [];
  const value = await scope.run(failedTags, fn);
  return { value, failedTags: [...new Set(failedTags)] };
}

interface Options {
  /** `${SITE_URL}/api/revalidate` */
  endpoint: string;
  secret: string;
  timeoutMs?: number;
  fetch?: typeof fetch;
}

/**
 * The admin's cache adapter. The public pages' cache lives in the public app,
 * so a write asks it to expire the tags it touched: one POST per batch of
 * tags, a 5-second timeout and one retry.
 */
export class HttpCacheInvalidator implements CacheInvalidator {
  constructor(private readonly opts: Options) {}

  async invalidate(...tags: string[]): Promise<void> {
    const unique = [...new Set(tags)];
    for (let i = 0; i < unique.length; i += MAX_TAGS) {
      const batch = unique.slice(i, i + MAX_TAGS);
      try {
        await this.sendWithRetry(batch);
      } catch (err) {
        const sink = scope.getStore();
        if (!sink) throw new CacheRefreshFailed(batch, { cause: err });
        console.error("[admin] public cache refresh failed", batch, err);
        sink.push(...batch);
      }
    }
  }

  private async sendWithRetry(tags: string[]) {
    try {
      await this.send(tags);
    } catch {
      await this.send(tags);
    }
  }

  private async send(tags: string[]) {
    const res = await (this.opts.fetch ?? fetch)(this.opts.endpoint, {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.opts.secret}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ tags }),
      cache: "no-store",
      signal: AbortSignal.timeout(this.opts.timeoutMs ?? 5_000),
    });
    if (!res.ok) throw new Error(`revalidate answered ${res.status}`);
  }
}
