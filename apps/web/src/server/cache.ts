import "server-only";
import type { CacheInvalidator } from "@portfolio/portfolio-sdk";
import { revalidateTag, updateTag } from "next/cache";

/**
 * updateTag gives read-your-own-writes but works only inside Server Actions;
 * route handlers and cron fall back to revalidateTag with the "max" profile.
 */
export class NextCacheInvalidator implements CacheInvalidator {
  async invalidate(...tags: string[]) {
    for (const tag of new Set(tags)) {
      try {
        updateTag(tag);
      } catch {
        revalidateTag(tag, "max");
      }
    }
  }
}
