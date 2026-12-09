import "server-only";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { createDb, type Db, schema } from "@portfolio/db";
import {
  DrizzleAuditLog,
  DrizzleEventSink,
  DrizzleRateLimiter,
  drizzleRepos,
} from "@portfolio/db/repositories";
import {
  AesGcmSecretBox,
  ConsoleEmail,
  LocalFsStorage,
  nodeHasher,
  randomBackupCode,
  osloOtp,
  ResendEmail,
  SimpleWebAuthn,
  TurnstileCheck,
  unconfiguredRepos,
  unconfiguredStorage,
  unpdfText,
  VercelBlobStorage,
} from "@portfolio/integrations";
import { createPortfolioClient, systemClock, type PortfolioDeps } from "@portfolio/portfolio-sdk";
import { ulid } from "ulid";
import { NextCacheInvalidator } from "./cache";
import { env } from "./env";

/**
 * Composition root (D19): the only file that picks concrete adapters. Storage
 * (Vercel Blob), email (Resend), GitHub and analytics providers are
 * swapped in here as their phases land; nothing else changes.
 */
export function createContainer(): PortfolioDeps {
  const db = getDb();
  return {
    repos: drizzleRepos(db),
    cache: new NextCacheInvalidator(),
    audit: new DrizzleAuditLog(db),
    clock: systemClock,
    storage: storage(),
    email: env.RESEND_API_KEY
      ? new ResendEmail({ apiKey: env.RESEND_API_KEY, from: env.RESEND_FROM })
      : new ConsoleEmail(),
    limiter: new DrizzleRateLimiter(db),
    hasher: nodeHasher,
    box: new AesGcmSecretBox(env.SECRET_BOX_KEY),
    otp: osloOtp,
    webauthn: new SimpleWebAuthn(env.BETTER_AUTH_URL),
    pdf: unpdfText,
    events: new DrizzleEventSink(db),
    analytics: [],
    repoProvider: unconfiguredRepos,
    newId: ulid,
    randomCode: randomBackupCode,
    ownerEmail: env.OWNER_EMAIL,
    analyticsSecret: env.ANALYTICS_SECRET,
  };
}

/** One database client per server instance, shared by the SDK and Better Auth. */
let db: Db | undefined;
const getDb = () =>
  (db ??= createDb({ url: env.DATABASE_URL, authToken: env.DATABASE_AUTH_TOKEN }));

/** Better Auth's database adapter over the same client and the auth tables. */
export const authDatabase = () =>
  drizzleAdapter(getDb(), {
    provider: "sqlite",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  });

/** Local uploads for development and e2e, served by app/uploads. */
export const localUploads = () =>
  !env.PRODUCTION || process.env.E2E === "1"
    ? new LocalFsStorage(`${process.cwd()}/.uploads`)
    : null;

/** Vercel Blob when configured; local disk outside production; else a clear refusal. */
function storage() {
  if (env.BLOB_READ_WRITE_TOKEN) return new VercelBlobStorage(env.BLOB_READ_WRITE_TOKEN);
  return localUploads() ?? unconfiguredStorage;
}

/** Built lazily, once per server instance. */
export const sdk = createPortfolioClient(createContainer);

/** Server-side Turnstile check for the contact form. */
export const humanCheck = new TurnstileCheck(env.TURNSTILE_SECRET_KEY);
