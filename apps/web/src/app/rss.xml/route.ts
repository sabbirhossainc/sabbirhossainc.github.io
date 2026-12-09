import { getRssFeed } from "@/server/loaders/rss";

/** RSS 2.0 of published own posts; cached and refreshed by the articles tag. */
export async function GET() {
  return new Response(await getRssFeed("en"), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
