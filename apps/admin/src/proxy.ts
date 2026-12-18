import { type NextRequest, NextResponse } from "next/server";
import { adminCsp } from "./server/csp";
import { checkOwner } from "./server/owner-check";
import { adminRoute, gate } from "./server/routes";

const NOT_FOUND = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>404: Not found</title></head><body><h1>404</h1><p>This page could not be found.</p></body></html>`;

const notFound = () =>
  new NextResponse(NOT_FOUND, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
      "Cache-Control": "private, no-store",
    },
  });

const noindex = (res: NextResponse) => {
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "private, no-store");
  return res;
};

/**
 * First gate for the admin (the server checks again on every page and action).
 * No session: the sign-in page. A signed-in account that isn't the owner's
 * GitHub id: 404, so the admin's existence isn't confirmed. No second factor
 * on this session: the verify page. See server/routes.ts for the table.
 */
export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const to = (p: string) => noindex(NextResponse.redirect(new URL(p, req.url)));
  const route = adminRoute(path);
  if (route === "to-admin") return to("/admin");
  if (route === "not-found") return notFound();
  if (route === "auth") return noindex(NextResponse.next());

  const { status } = await checkOwner(req.headers);
  const d = gate(path, req.nextUrl.searchParams, status);
  if (d.kind === "not-found") return notFound();
  if (d.kind === "redirect") return to(d.to);
  const res = NextResponse.next();
  res.headers.set("Content-Security-Policy", adminCsp(process.env.NODE_ENV === "development"));
  return noindex(res);
}

export const config = {
  // Next.js internals, Vercel's own paths and static files skip the proxy.
  matcher: ["/((?!_next/|_vercel/|favicon.ico|.*\\.(?:png|ico|svg|webmanifest|txt)$).*)"],
};
