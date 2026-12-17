"use server";

import type { ActionResult } from "@portfolio/contracts";
import { DomainError } from "@portfolio/portfolio-sdk";
import { cookies, headers } from "next/headers";
import { renderSVG } from "uqr";
import { auth } from "../auth";
import { sdk } from "../container";
import { env } from "../env";
import { requireFreshOwner, requirePendingOwner, safeNext } from "../guard";
import { toResult } from "./result";

/**
 * The second factor (D32). The verify page's actions need only the owner's
 * GitHub session; everything that changes a factor or a session needs a
 * factor from the last 10 minutes. The SDK does the checks, the lockout and
 * the audit; these actions only carry values to and from the browser.
 */

const log = (err: unknown) => console.error("[admin:mfa]", err);
const mfa = () => sdk.internal.mfa();

/** The passkey challenge, sealed by the SDK, lives in a short httpOnly cookie. */
const CHALLENGE_COOKIE = "admin.webauthn";
async function keepChallenge(state: string) {
  (await cookies()).set(CHALLENGE_COOKIE, state, {
    httpOnly: true,
    sameSite: "strict",
    secure: env.PRODUCTION && env.BETTER_AUTH_URL.startsWith("https://"),
    path: "/admin",
    maxAge: 5 * 60,
  });
}
/** Read once: a challenge can't be offered twice. */
async function takeChallenge(): Promise<string> {
  const jar = await cookies();
  const state = jar.get(CHALLENGE_COOKIE)?.value;
  jar.delete({ name: CHALLENGE_COOKIE, path: "/admin" });
  if (!state) throw new DomainError("VALIDATION", "The passkey request expired. Try again.");
  return state;
}

// ---- verify page: sign-in step two ----

export async function startTotpEnrolment(): Promise<
  ActionResult<{ secret: string; qrSvg: string }>
> {
  const me = await requirePendingOwner();
  return toResult(async () => {
    const { uri, secret } = await mfa().beginTotp(me.userId, me.email || me.name);
    return { secret, qrSvg: renderSVG(uri, { border: 2 }) };
  }, log);
}

/**
 * Checks a TOTP code. The first successful code confirms enrolment, and then
 * the ten backup codes are made and returned, once.
 */
export async function submitTotp(
  code: string,
  next: string,
): Promise<ActionResult<{ next: string; backupCodes: string[] | null }>> {
  const me = await requirePendingOwner();
  return toResult(async () => {
    const s = mfa();
    const firstTime = !(await s.hasTotp(me.userId));
    await s.verifyTotp(me.userId, me.sessionId, code.trim());
    const backupCodes = firstTime ? await s.regenerateBackupCodes(me.userId) : null;
    return { next: safeNext(next), backupCodes };
  }, log);
}

export async function submitBackupCode(
  code: string,
  next: string,
): Promise<ActionResult<{ next: string; remaining: number }>> {
  const me = await requirePendingOwner();
  return toResult(async () => {
    const { remaining } = await mfa().verifyBackupCode(me.userId, me.sessionId, code.trim());
    return { next: safeNext(next), remaining };
  }, log);
}

export async function startPasskeySignIn(): Promise<ActionResult<{ options: unknown }>> {
  const me = await requirePendingOwner();
  return toResult(async () => {
    const { options, state } = await mfa().beginPasskeyAuthentication(me.userId, me.sessionId);
    await keepChallenge(state);
    return { options };
  }, log);
}

export async function finishPasskeySignIn(
  response: unknown,
  next: string,
): Promise<ActionResult<{ next: string }>> {
  const me = await requirePendingOwner();
  return toResult(async () => {
    const state = await takeChallenge();
    await mfa().finishPasskeyAuthentication(me.userId, me.sessionId, { state, response });
    return { next: safeNext(next) };
  }, log);
}

// ---- security page: changes need a fresh factor ----

export async function startPasskeyRegistration(): Promise<ActionResult<{ options: unknown }>> {
  const me = await requireFreshOwner();
  return toResult(async () => {
    const { options, state } = await mfa().beginPasskeyRegistration(
      me.owner.id,
      me.sessionId,
      me.email || me.name,
    );
    await keepChallenge(state);
    return { options };
  }, log);
}

export async function finishPasskeyRegistration(
  response: unknown,
  name: string,
): Promise<ActionResult<{ id: string }>> {
  const me = await requireFreshOwner();
  return toResult(async () => {
    const state = await takeChallenge();
    return mfa().finishPasskeyRegistration(me.owner.id, me.sessionId, { state, response, name });
  }, log);
}

export async function removePasskey(id: string): Promise<ActionResult<null>> {
  const me = await requireFreshOwner();
  return toResult(async () => {
    await mfa().removePasskey(me.owner.id, id);
    return null;
  }, log);
}

export async function regenerateBackupCodes(): Promise<ActionResult<{ codes: string[] }>> {
  const me = await requireFreshOwner();
  return toResult(async () => ({ codes: await mfa().regenerateBackupCodes(me.owner.id) }), log);
}

/** Ends one of the owner's other sessions, by id; tokens never reach the browser. */
export async function revokeSession(id: string): Promise<ActionResult<null>> {
  const me = await requireFreshOwner();
  return toResult(async () => {
    if (id === me.sessionId) throw new DomainError("VALIDATION", "Use Sign out for this session");
    const h = await headers();
    const all = await auth.api.listSessions({ headers: h });
    const target = all.find((s) => s.id === id);
    if (!target) throw new DomainError("NOT_FOUND", "Session not found");
    await auth.api.revokeSession({ headers: h, body: { token: target.token } });
    await sdk.admin(me.owner).audit.record("session.revoke", "session", id);
    return null;
  }, log);
}

export async function revokeOtherSessions(): Promise<ActionResult<null>> {
  const me = await requireFreshOwner();
  return toResult(async () => {
    await auth.api.revokeOtherSessions({ headers: await headers() });
    await sdk.admin(me.owner).audit.record("session.revoke_others", "session", me.sessionId);
    return null;
  }, log);
}
