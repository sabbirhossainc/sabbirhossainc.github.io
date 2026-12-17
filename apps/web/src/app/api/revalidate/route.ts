import { revalidateTag } from "next/cache";
import { env } from "@/server/env";
import { handleRevalidate } from "@/server/revalidate";

/**
 * Cache refresh for the admin app, which saves content but can't expire this
 * app's cache itself. `{ expire: 0 }`: the next request is a blocking miss,
 * so a saved change shows on the very next page view.
 */
export const POST = (req: Request) =>
  handleRevalidate(req, {
    secret: env.REVALIDATE_SECRET,
    expire: (tag) => revalidateTag(tag, { expire: 0 }),
  });
