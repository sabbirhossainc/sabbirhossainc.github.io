import "server-only";
import type { ActionResult } from "@portfolio/contracts";
import { toResult as sdkToResult } from "@portfolio/portfolio-sdk";
import { collectRefreshFailures } from "../cache";
import { auditLog } from "../container";

export const REFRESH_WARNING =
  "Your change is saved, but the public site may show the old version until its cache expires. Save again to retry.";

/**
 * The SDK's toResult for admin writes, plus the public cache refresh: if the
 * public site couldn't be told to expire what this write touched, the change
 * stays saved, the audit log records the failed refresh with its tags, and the
 * owner gets a warning with the success.
 */
export async function toResult<T>(
  fn: () => Promise<T>,
  onUnknown?: (err: unknown) => void,
): Promise<ActionResult<T>> {
  const { value: r, failedTags } = await collectRefreshFailures(() => sdkToResult(fn, onUnknown));
  if (!r.ok || failedTags.length === 0) return r;
  await auditLog()
    .record({
      actorId: null,
      action: "cache.refresh_failed",
      entity: "cache",
      entityId: null,
      diff: { tags: failedTags },
    })
    .catch((err: unknown) => console.error("[admin] audit of failed refresh failed", err));
  return { ...r, warning: REFRESH_WARNING };
}
