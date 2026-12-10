import { DomainError } from "../domain/errors";
import type { Hasher, Otp, RateLimiter, SecretBox, WebAuthn } from "../ports/infra";
import type { MfaRepository } from "../ports/repositories";
import { BackupCode, TotpCode } from "../schemas";
import type { Shared } from "./shared";

export const FACTOR_MAX_AGE_MS = 12 * 3_600_000;
export const FRESH_MAX_AGE_MS = 10 * 60_000;
const LOCKOUT = { max: 5, windowMs: 15 * 60_000 };
const BACKUP_COUNT = 10;
/** How long a passkey challenge stays usable. */
export const CHALLENGE_MAX_AGE_MS = 5 * 60_000;

type Ceremony = "register" | "authenticate";
interface ChallengeState {
  k: Ceremony;
  c: string;
  u: string;
  s: string;
  exp: number;
}

export interface FactorSummary {
  totp: boolean;
  passkeys: { id: string; name: string; createdAt: Date }[];
  backupCodesLeft: number;
}

/**
 * The second factor lives here, not in Better Auth: its 2FA plugin doesn't
 * gate OAuth sign-in (D47). A GitHub session is step one; requireOwner()
 * also needs a verification on the session that is fresh enough.
 */
export class MfaService {
  constructor(
    private d: Pick<Shared, "clock" | "audit"> & {
      mfa: MfaRepository;
      otp: Otp;
      box: SecretBox;
      hasher: Hasher;
      limiter: RateLimiter;
      randomCode: () => string;
      webauthn: WebAuthn;
      newId: () => string;
    },
  ) {}

  async hasTotp(userId: string): Promise<boolean> {
    return !!(await this.d.mfa.getTotp(userId))?.confirmedAt;
  }

  /** Starts enrolment: stores a sealed secret and returns the otpauth URI for the QR code. */
  async beginTotp(userId: string, account: string): Promise<{ uri: string; secret: string }> {
    if (await this.hasTotp(userId)) throw new DomainError("CONFLICT", "TOTP is already set up");
    const secret = this.d.otp.generateSecret();
    await this.d.mfa.saveTotp(userId, this.d.box.seal(secret));
    return { secret, uri: this.d.otp.keyUri(secret, account, "sabbirhossain.dev") };
  }

  private async guard(userId: string) {
    if (!(await this.d.limiter.consume(`mfa:${userId}`, LOCKOUT.max, LOCKOUT.windowMs))) {
      await this.d.audit.record({
        actorId: userId,
        action: "mfa.lockout",
        entity: "user",
        entityId: userId,
      });
      throw new DomainError("RATE_LIMITED", "Too many attempts. Wait 15 minutes.");
    }
  }

  private async success(
    userId: string,
    sessionId: string,
    method: "totp" | "passkey" | "backup_code",
  ) {
    await this.d.limiter.reset(`mfa:${userId}`);
    await this.d.mfa.markSession(sessionId, method, this.d.clock.now());
    await this.d.audit.record({
      actorId: userId,
      action: `mfa.verify.${method}`,
      entity: "session",
      entityId: sessionId,
    });
  }

  /** Confirms enrolment or verifies a sign-in; both mark the session. */
  async verifyTotp(userId: string, sessionId: string, code: string): Promise<void> {
    await this.guard(userId);
    const rec = await this.d.mfa.getTotp(userId);
    if (!rec) throw new DomainError("NOT_FOUND", "Set up TOTP first");
    const valid =
      TotpCode.safeParse(code).success &&
      this.d.otp.verify(this.d.box.open(rec.secretSealed), code, this.d.clock.now());
    if (!valid)
      throw new DomainError("VALIDATION", "That code didn't work", { code: ["Invalid code"] });
    if (!rec.confirmedAt) await this.d.mfa.confirmTotp(userId, this.d.clock.now());
    await this.success(userId, sessionId, "totp");
  }

  /** Returns ten new codes once; only hashes are stored. Old codes stop working. */
  async regenerateBackupCodes(userId: string): Promise<string[]> {
    const codes = Array.from({ length: BACKUP_COUNT }, () => this.d.randomCode());
    await this.d.mfa.replaceBackupCodes(
      userId,
      await Promise.all(codes.map((c) => this.d.hasher.hash(c.toLowerCase()))),
    );
    await this.d.audit.record({
      actorId: userId,
      action: "mfa.backup_codes.regenerate",
      entity: "user",
      entityId: userId,
    });
    return codes;
  }

  async verifyBackupCode(
    userId: string,
    sessionId: string,
    code: string,
  ): Promise<{ remaining: number }> {
    await this.guard(userId);
    const bad = () =>
      new DomainError("VALIDATION", "That code didn't work", { code: ["Invalid code"] });
    if (!BackupCode.safeParse(code).success) throw bad();
    const unused = await this.d.mfa.unusedBackupCodes(userId);
    for (const c of unused) {
      if (await this.d.hasher.verify(code.toLowerCase(), c.hash)) {
        if (!(await this.d.mfa.useBackupCode(c.id, this.d.clock.now()))) throw bad();
        await this.success(userId, sessionId, "backup_code");
        return { remaining: unused.length - 1 };
      }
    }
    throw bad();
  }

  /** What the security page and the verify page show. */
  async factors(userId: string): Promise<FactorSummary> {
    const [totp, passkeys, codes] = await Promise.all([
      this.hasTotp(userId),
      this.d.mfa.listPasskeys(userId),
      this.d.mfa.unusedBackupCodes(userId),
    ]);
    return {
      totp,
      passkeys: passkeys.map(({ id, name, createdAt }) => ({ id, name, createdAt })),
      backupCodesLeft: codes.length,
    };
  }

  /**
   * The challenge travels sealed (AES-GCM) and bound to this user, session
   * and ceremony, so the SDK keeps no state between the two halves and a
   * challenge from another session or another step is useless.
   */
  private sealChallenge(k: Ceremony, challenge: string, userId: string, sessionId: string) {
    const st: ChallengeState = {
      k,
      c: challenge,
      u: userId,
      s: sessionId,
      exp: this.d.clock.now().getTime() + CHALLENGE_MAX_AGE_MS,
    };
    return this.d.box.seal(JSON.stringify(st));
  }

  private openChallenge(state: string, k: Ceremony, userId: string, sessionId: string): string {
    const expired = () => new DomainError("VALIDATION", "The passkey request expired. Try again.");
    let st: ChallengeState;
    try {
      st = JSON.parse(this.d.box.open(state)) as ChallengeState;
    } catch {
      throw expired();
    }
    if (
      st.k !== k ||
      st.u !== userId ||
      st.s !== sessionId ||
      typeof st.c !== "string" ||
      st.exp < this.d.clock.now().getTime()
    )
      throw expired();
    return st.c;
  }

  async beginPasskeyRegistration(
    userId: string,
    sessionId: string,
    userName: string,
  ): Promise<{ options: unknown; state: string }> {
    const existing = await this.d.mfa.listPasskeys(userId);
    const { options, challenge } = await this.d.webauthn.registrationOptions({
      userId,
      userName,
      exclude: existing.map(({ credentialId, transports }) => ({ credentialId, transports })),
    });
    return { options, state: this.sealChallenge("register", challenge, userId, sessionId) };
  }

  async finishPasskeyRegistration(
    userId: string,
    sessionId: string,
    input: { state: string; response: unknown; name?: string | undefined },
  ): Promise<{ id: string }> {
    const challenge = this.openChallenge(input.state, "register", userId, sessionId);
    const cred = await this.d.webauthn.verifyRegistration({ response: input.response, challenge });
    if (!cred) throw new DomainError("VALIDATION", "The passkey couldn't be verified");
    if (await this.d.mfa.findPasskey(cred.credentialId))
      throw new DomainError("CONFLICT", "That passkey is already registered");
    const name = (input.name ?? "").trim().slice(0, 60) || "Passkey";
    const id = this.d.newId();
    await this.d.mfa.addPasskey(userId, { ...cred, id, name });
    await this.d.audit.record({
      actorId: userId,
      action: "mfa.passkey.add",
      entity: "passkey",
      entityId: id,
      diff: { name },
    });
    return { id };
  }

  async beginPasskeyAuthentication(
    userId: string,
    sessionId: string,
  ): Promise<{ options: unknown; state: string }> {
    const keys = await this.d.mfa.listPasskeys(userId);
    if (!keys.length) throw new DomainError("NOT_FOUND", "No passkey is registered");
    const { options, challenge } = await this.d.webauthn.authenticationOptions({
      allow: keys.map(({ credentialId, transports }) => ({ credentialId, transports })),
    });
    return { options, state: this.sealChallenge("authenticate", challenge, userId, sessionId) };
  }

  /** Counts towards the same lockout as codes; marks the session on success. */
  async finishPasskeyAuthentication(
    userId: string,
    sessionId: string,
    input: { state: string; response: unknown },
  ): Promise<void> {
    await this.guard(userId);
    const bad = () => new DomainError("VALIDATION", "That passkey didn't work");
    const challenge = this.openChallenge(input.state, "authenticate", userId, sessionId);
    const credId = this.d.webauthn.responseCredentialId(input.response);
    const key = credId ? await this.d.mfa.findPasskey(credId) : null;
    if (!key || key.userId !== userId) throw bad();
    const ok = await this.d.webauthn.verifyAuthentication({
      response: input.response,
      challenge,
      credential: key,
    });
    if (!ok) throw bad();
    await this.d.mfa.updatePasskeyCounter(key.id, ok.newCounter);
    await this.success(userId, sessionId, "passkey");
  }

  async removePasskey(userId: string, id: string): Promise<void> {
    if (!(await this.d.mfa.removePasskey(userId, id)))
      throw new DomainError("NOT_FOUND", "Passkey not found");
    await this.d.audit.record({
      actorId: userId,
      action: "mfa.passkey.remove",
      entity: "passkey",
      entityId: id,
    });
  }

  /** "missing", "stale" (needs a new code) or "ok", for the guard. */
  async factorStatus(
    sessionId: string,
    opts: { fresh?: boolean } = {},
  ): Promise<"missing" | "stale" | "ok"> {
    const f = await this.d.mfa.sessionFactor(sessionId);
    if (!f) return "missing";
    const age = this.d.clock.now().getTime() - f.verifiedAt.getTime();
    return age <= (opts.fresh ? FRESH_MAX_AGE_MS : FACTOR_MAX_AGE_MS) ? "ok" : "stale";
  }

  githubAccountId(userId: string): Promise<string | null> {
    return this.d.mfa.githubAccountId(userId);
  }
}
