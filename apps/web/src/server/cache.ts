import "server-only";
import type { CacheInvalidator } from "@portfolio/portfolio-sdk";
import { revalidateTag, updateTag } from "next/cache";

/**
 * The public site's own invalidations (cron jobs). updateTag gives
 * read-your-own-writes but works only inside Server Actions; route handlers
 * and cron fall back to revalidateTag with `{ expire: 0 }`, so a scheduled
 * publish shows on the next request instead of after a stale view.
 */
export class NextCacheInvalidator implements CacheInvalidator {
  async invalidate(...tags: string[]) {
    for (const tag of new Set(tags)) {
      try {
        updateTag(tag);
      } catch {
        revalidateTag(tag, { expire: 0 });
      }
    }
  }
}
