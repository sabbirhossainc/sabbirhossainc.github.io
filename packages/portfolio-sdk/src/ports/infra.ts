/** Infrastructure ports. Adapters live in db, integrations and apps/web. */
import type { Locale } from "../domain/locale";

export interface Clock {
  now(): Date;
}
export const systemClock: Clock = { now: () => new Date() };

/** Wraps next/cache: updateTag from actions, revalidateTag elsewhere. */
export interface CacheInvalidator {
  invalidate(...tags: string[]): Promise<void>;
}

export interface StoredObject {
  key: string;
  url: string;
  bytes: number;
}
export interface StorageProvider {
  put(key: string, body: Blob | Uint8Array, meta: { mime: string }): Promise<StoredObject>;
  remove(key: string): Promise<void>;
  /** The stored bytes, or null when the key is gone (serves the résumé path). */
  read(key: string): Promise<{ body: Uint8Array; mime: string } | null>;
}

/** Plain text of a PDF, for the résumé privacy check. */
export interface PdfText {
  extract(body: Uint8Array): Promise<string>;
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}
export interface EmailProvider {
  send(msg: EmailMessage): Promise<void>;
}

export interface RateLimiter {
  /** Counts one hit; false when the key is over `max` in the window. */
  consume(key: string, max: number, windowMs: number): Promise<boolean>;
  reset(key: string): Promise<void>;
}

export interface AuditEntry {
  actorId: string | null;
  action: string; // "project.update"
  entity: string;
  entityId?: string | null;
  diff?: unknown;
  ipHash?: string | null;
}
export interface AuditLog {
  record(e: AuditEntry): Promise<void>;
}

/** AES-256-GCM in production, key from env. */
export interface SecretBox {
  seal(plain: string): string;
  open(sealed: string): string;
}

/** Hashing for backup codes, visitor and IP hashes. */
export interface Hasher {
  hash(value: string): Promise<string>;
  verify(value: string, hash: string): Promise<boolean>;
  /** Keyed, fast digest for analytics (salt rotates daily). */
  digest(value: string, salt: string): string;
}

/** RFC 6238 TOTP (6 digits, 30 s), checked one step either side of `at`. */
export interface Otp {
  generateSecret(): string;
  verify(secret: string, code: string, at: Date): boolean;
  keyUri(secret: string, account: string, issuer: string): string;
}

/** A stored passkey, as the WebAuthn adapter needs it. */
export interface PasskeyCredential {
  credentialId: string;
  /** base64url of the COSE public key. */
  publicKey: string;
  counter: number;
  transports: string[];
}

/**
 * WebAuthn ceremonies (@simplewebauthn/server in production). Options and
 * responses are opaque JSON that pass between the browser and the adapter;
 * the relying party id and origin are fixed when the adapter is built.
 */
export interface WebAuthn {
  registrationOptions(o: {
    userId: string;
    userName: string;
    exclude: Pick<PasskeyCredential, "credentialId" | "transports">[];
  }): Promise<{ options: unknown; challenge: string }>;
  verifyRegistration(o: {
    response: unknown;
    challenge: string;
  }): Promise<PasskeyCredential | null>;
  authenticationOptions(o: {
    allow: Pick<PasskeyCredential, "credentialId" | "transports">[];
  }): Promise<{ options: unknown; challenge: string }>;
  /** The credential id the browser answered with, before verification. */
  responseCredentialId(response: unknown): string | null;
  verifyAuthentication(o: {
    response: unknown;
    challenge: string;
    credential: PasskeyCredential;
  }): Promise<{ newCounter: number } | null>;
}

// ---- analytics (strategy: one provider per source) ----
export type Range = { from: Date; to: Date; tz: string };
export type Dimension = "path" | "referrer" | "country" | "device" | "locale";
export type Point = { t: string; views: number; visitors: number };
export type Ranked = { key: string; value: number };
export interface AnalyticsProvider {
  readonly id: "own" | "umami";
  summary(r: Range): Promise<{ views: number; visitors: number }>;
  series(r: Range, unit: "hour" | "day"): Promise<Point[]>;
  top(r: Range, by: Dimension, limit: number): Promise<Ranked[]>;
  activeNow(): Promise<number>;
}
export interface TrackedEvent {
  at: Date;
  type: "pageview" | "read" | "contact_submit" | "resume_download" | "outbound";
  path: string;
  locale: Locale;
  refHost: string | null;
  country: string | null;
  device: string | null;
  browser: string | null;
  visitorHash: string;
  sessionHash: string;
}
export interface EventSink {
  record(e: TrackedEvent): Promise<void>;
}

// ---- integrations ----
export interface RepoSummary {
  id: number;
  fullName: string;
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  updatedAt: Date;
  private: boolean;
}
export interface RepoDetail extends RepoSummary {
  homepage: string | null;
  htmlUrl: string;
  topics: string[];
  languages: Record<string, number>;
  readmeMd: string | null;
  dependencies: string[];
  createdAt: Date;
}
export interface RepoProvider {
  listRepos(token: string, page: number): Promise<RepoSummary[]>;
  getRepo(
    token: string,
    fullName: string,
    etag?: string | null,
  ): Promise<{ repo: RepoDetail; etag: string | null } | "not-modified">;
}

export interface DeployTarget {
  provider: "vercel" | "netlify";
  projectId: string;
}
export interface DeployInfo {
  url: string | null;
  state: string;
  deployedAt: Date | null;
}
export interface DeployProvider {
  readonly id: "vercel" | "netlify";
  findByRepo(fullName: string): Promise<DeployTarget | null>;
  latest(target: DeployTarget): Promise<DeployInfo>;
}
