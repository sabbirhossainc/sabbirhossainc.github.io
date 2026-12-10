import { sdk } from "@/server/container";

const MAX_BODY = 2_000;

/**
 * Own-events beacon (D50). No cookies, no IPs stored: the service hashes the
 * address with a salt that rotates daily and drops bots. Always answers 204
 * so the page can't tell a dropped event from a recorded one.
 */
export async function POST(req: Request) {
  const host = req.headers.get("host") ?? "";
  const origin = req.headers.get("origin");
  // Same-site only: a page on another origin can't fill our analytics.
  if (origin) {
    try {
      if (new URL(origin).host !== host) return new Response(null, { status: 204 });
    } catch {
      return new Response(null, { status: 204 });
    }
  }
  const text = await req.text();
  if (text.length > MAX_BODY) return new Response(null, { status: 204 });
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 204 });
  }
  const fwd = req.headers.get("x-vercel-forwarded-for") ?? req.headers.get("x-forwarded-for") ?? "";
  try {
    await sdk.public.analytics.track(body, {
      ip: fwd.split(",")[0]?.trim() || "unknown",
      userAgent: req.headers.get("user-agent") ?? "",
      country: req.headers.get("x-vercel-ip-country"),
      host,
    });
  } catch (err) {
    console.error("[events]", err);
  }
  return new Response(null, { status: 204 });
}
