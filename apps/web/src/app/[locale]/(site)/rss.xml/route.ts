import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { getLocaleState } from "@/server/public";
import { getRssFeed } from "@/server/loaders/rss";

/** RSS 2.0 of published own posts per language; cached and refreshed by the articles tag. */
export async function GET(_req: Request, ctx: RouteContext<"/[locale]/rss.xml">) {
  const { locale } = await ctx.params;
  if (!hasLocale(routing.locales, locale)) return new Response("Not found", { status: 404 });
  if ((await getLocaleState(locale)) === "hidden")
    return new Response("Not found", { status: 404 });
  return new Response(await getRssFeed(locale), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
