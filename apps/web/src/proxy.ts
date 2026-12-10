import createIntlProxy from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { LOCALE_COOKIE, routing } from "./i18n/routing";
import { sdk } from "./server/container";
import { adminCsp } from "./server/csp";
import { hostRule } from "./server/host-rule";
import { checkOwner } from "./server/owner-check";
import { safeNext, verifyUrl } from "./server/verify-url";

const NOT_FOUND = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>404: Not found</title></head><body><h1>404</h1><p>This page could not be found.</p></body></html>`;

const intl = createIntlProxy(routing);

const notFound = () =>
  new NextResponse(NOT_FOUND, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "private, no-store",
    },
  });

/**
 * Public pages: next-intl rewrites unprefixed URLs to /en/… and redirects
 * /en/… back to the clean URL. The one redirect of our own is the remembered
 * choice: the bare "/" goes to /bn when the switcher saved "bn" and Bangla is
 * live. Deep links are never redirected, and Accept-Language is never read (D47).
 */
async function publicProxy(req: NextRequest) {
  if (req.nextUrl.pathname === "/" && req.cookies.get(LOCALE_COOKIE)?.value === "bn") {
    const flags = await sdk.public.flags.all().catch(() => ({}) as Record<string, string>);
    if (flags["locale.bn"] === "live") return NextResponse.redirect(new URL("/bn", req.url));
  }
  return intl(req);
}

/**
 * First gate for /admin (the server checks again on every page and action).
 * No session: the sign-in page. A signed-in account that isn't the owner's
 * GitHub id: 404, so the admin's existence isn't confirmed. No second factor
 * on this session: the verify page.
 */
export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const rule = hostRule(
    req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "",
    path,
    process.env.ADMIN_HOST,
  );
  if (rule === "to-admin") return NextResponse.redirect(new URL("/admin", req.url));
  if (rule === "not-found") return notFound();
  if (path !== "/admin" && !path.startsWith("/admin/")) return publicProxy(req);
  const c = await checkOwner(req.headers);
  const to = (p: string) => NextResponse.redirect(new URL(p, req.url));
  const next = () => {
    const res = NextResponse.next();
    res.headers.set("Content-Security-Policy", adminCsp(process.env.NODE_ENV === "development"));
    return res;
  };
  const noindex = (res: NextResponse) => {
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  };

  if (c.status === "not-owner") return notFound();
  if (path === "/admin/sign-in") return noindex(c.status === "ok" ? to("/admin") : next());
  if (c.status === "signed-out") return noindex(to("/admin/sign-in"));
  if (path === "/admin/verify")
    return noindex(
      c.status === "ok" && !req.nextUrl.searchParams.has("fresh")
        ? to(safeNext(req.nextUrl.searchParams.get("next")))
        : next(),
    );
  if (c.status === "needs-factor")
    return noindex(to(verifyUrl("factor", path + req.nextUrl.search)));
  return noindex(next());
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    // Public pages: not the API, files (anything with a dot: sitemap, robots,
    // icons, the résumé PDF), uploads or Next.js internals.
    "/((?!api|admin|_next|_vercel|uploads|pdf|.*\\..*).*)",
    // The English feed has a dot, and still needs the /en rewrite.
    "/rss.xml",
  ],
};
