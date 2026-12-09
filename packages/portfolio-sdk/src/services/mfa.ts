import { DomainError } from "../domain/errors";
import type { Hasher, Otp, RateLimiter, SecretBox } from "../ports/infra";
import type { MfaRepository } from "../ports/repositories";
import { BackupCode, TotpCode } from "../schemas";
import type { Shared } from "./shared";

export const FACTOR_MAX_AGE_MS = 12 * 3_600_000;
export const FRESH_MAX_AGE_MS = 10 * 60_000;
const LOCKOUT = { max: 5, windowMs: 15 * 60_000 };
const BACKUP_COUNT = 10;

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

  /** Called by the passkey flow (Phase 8) after @simplewebauthn verifies. */
  markPasskey(userId: string, sessionId: string): Promise<void> {
    return this.success(userId, sessionId, "passkey");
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
