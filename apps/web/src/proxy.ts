import { type NextRequest, NextResponse } from "next/server";
import { adminCsp } from "./server/csp";
import { checkOwner } from "./server/owner-check";
import { safeNext, verifyUrl } from "./server/verify-url";

const NOT_FOUND = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>404: Not found</title></head><body><h1>404</h1><p>This page could not be found.</p></body></html>`;

/**
 * First gate for /admin (the server checks again on every page and action).
 * No session: the sign-in page. A signed-in account that isn't the owner's
 * GitHub id: 404, so the admin's existence isn't confirmed. No second factor
 * on this session: the verify page.
 */
export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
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

  if (c.status === "not-owner")
    return new NextResponse(NOT_FOUND, {
      status: 404,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "private, no-store",
      },
    });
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
  matcher: ["/admin", "/admin/:path*"],
};
