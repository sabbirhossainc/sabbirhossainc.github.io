import "server-only";
import { mintOwner } from "@portfolio/portfolio-sdk/internal";
import type { Owner } from "@portfolio/portfolio-sdk";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { checkOwner } from "./owner-check";
import { safeNext, verifyUrl } from "./verify-url";

export { safeNext, verifyUrl };

export interface OwnerSession {
  owner: Owner;
  sessionId: string;
  email: string;
  name: string;
}

/**
 * Every admin page, action and route calls this on the server, even though
 * proxy.ts already checked: 404 for anyone but the owner, the sign-in page
 * without a session, the verify page without a second factor. The Owner it
 * returns is the only way to reach the SDK's writers.
 */
export const requireOwner = cache(async (opts: { fresh?: boolean } = {}): Promise<OwnerSession> => {
  const h = await headers();
  const c = await checkOwner(h, opts);
  switch (c.status) {
    case "signed-out":
      redirect("/admin/sign-in");
    case "not-owner":
      notFound();
    case "needs-factor":
      redirect(verifyUrl(opts.fresh ? "fresh" : "factor", returnPath(h)));
    case "ok":
      return { owner: mintOwner(c.userId), sessionId: c.sessionId, email: c.email, name: c.name };
  }
});

/** Sensitive actions (deletes, factor and session changes, exports): a factor from the last 10 minutes. */
export const requireFreshOwner = () => requireOwner({ fresh: true });

/**
 * For the verify page's own actions: the owner's GitHub session, with or
 * without a second factor yet. Never hands out an Owner, so it can't reach
 * the SDK's writers.
 */
export async function requirePendingOwner() {
  const c = await checkOwner(await headers());
  if (c.status === "signed-out") redirect("/admin/sign-in");
  if (c.status === "not-owner") notFound();
  return { userId: c.userId, sessionId: c.sessionId, email: c.email, name: c.name };
}

/** Where to come back to: the page that sent a server action, or the page being opened. */
function returnPath(h: Headers): string {
  const ref = h.get("referer");
  const host = h.get("host");
  if (!ref) return "/admin";
  try {
    const u = new URL(ref);
    if (host && u.host !== host) return "/admin";
    return safeNext(u.pathname + u.search);
  } catch {
    return "/admin";
  }
}
