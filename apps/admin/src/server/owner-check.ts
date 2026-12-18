import { auth } from "./auth";
import { sdk } from "./container";
import { env } from "./env";

export type OwnerCheck =
  | { status: "signed-out" }
  | { status: "not-owner" }
  | { status: "needs-factor"; userId: string; sessionId: string; email: string; name: string }
  | { status: "ok"; userId: string; sessionId: string; email: string; name: string };

/**
 * The one owner check, shared by proxy.ts and requireOwner(): a live session,
 * the GitHub account id the server expects, and a second factor on this
 * session from the last 12 hours (or the last 10 minutes when `fresh`).
 */
export async function checkOwner(
  headers: Headers,
  opts: { fresh?: boolean } = {},
): Promise<OwnerCheck> {
  const s = await auth.api.getSession({ headers });
  if (!s) return { status: "signed-out" };
  const mfa = sdk.internal.mfa();
  const githubId = await mfa.githubAccountId(s.user.id);
  if (!githubId || githubId !== env.OWNER_GITHUB_ID || env.OWNER_GITHUB_ID === "0")
    return { status: "not-owner" };
  const who = {
    userId: s.user.id,
    sessionId: s.session.id,
    email: s.user.email,
    name: s.user.name,
  };
  if ((await mfa.factorStatus(s.session.id, opts)) !== "ok")
    return { status: "needs-factor", ...who };
  return { status: "ok", ...who };
}
