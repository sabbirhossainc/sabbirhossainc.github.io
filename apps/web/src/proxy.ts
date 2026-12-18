import createIntlProxy from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { LOCALE_COOKIE, routing } from "./i18n/routing";
import { sdk } from "./server/container";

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
 * The admin lives in its own app (apps/admin, admin.sabbirhossain.dev). Here
 * /admin and Better Auth's /api/auth are plain 404s, never a locale redirect,
 * so the public site doesn't confirm an admin exists.
 */
const isAdminOrAuth = (path: string) =>
  path === "/admin" ||
  path.startsWith("/admin/") ||
  path === "/api/auth" ||
  path.startsWith("/api/auth/");

export async function proxy(req: NextRequest) {
  if (isAdminOrAuth(req.nextUrl.pathname)) return notFound();
  return publicProxy(req);
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/api/auth",
    "/api/auth/:path*",
    // Public pages: not the API, files (anything with a dot: sitemap, robots,
    // icons, the résumé PDF), uploads or Next.js internals.
    "/((?!api|admin|_next|_vercel|uploads|pdf|.*\\..*).*)",
    // The English feed has a dot, and still needs the /en rewrite.
    "/rss.xml",
  ],
};
