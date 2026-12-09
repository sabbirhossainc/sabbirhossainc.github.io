import "server-only";
import { mintOwner } from "@portfolio/portfolio-sdk/internal";
import type { Owner } from "@portfolio/portfolio-sdk";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { checkOwner } from "./owner-check";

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
  const c = await checkOwner(await headers(), opts);
  switch (c.status) {
    case "signed-out":
      redirect("/admin/sign-in");
    case "not-owner":
      notFound();
    case "needs-factor":
      redirect(opts.fresh ? "/admin/verify?fresh=1" : "/admin/verify");
    case "ok":
      return { owner: mintOwner(c.userId), sessionId: c.sessionId, email: c.email, name: c.name };
  }
});
