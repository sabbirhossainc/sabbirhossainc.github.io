import "server-only";
import { resolve } from "node:path";
import { createDb, type Db, schema } from "@portfolio/db";
import {
  DrizzleAnalyticsStore,
  DrizzleAuditLog,
  DrizzleEventSink,
  DrizzleOwnAnalytics,
  DrizzleRateLimiter,
  drizzleRepos,
  githubAccessTokenEnc,
} from "@portfolio/db/repositories";
import {
  AesGcmSecretBox,
  ConsoleEmail,
  deployProviders,
  GitHubImageFetcher,
  GitHubRepoProvider,
  LocalFsStorage,
  nodeHasher,
  randomBackupCode,
  osloOtp,
  ResendEmail,
  SimpleWebAuthn,
  UmamiAnalytics,
  unconfiguredStorage,
  unpdfText,
  VercelBlobStorage,
} from "@portfolio/integrations";
import { type CacheInvalidator, systemClock, type PortfolioDeps } from "@portfolio/portfolio-sdk";
import { symmetricDecrypt } from "better-auth/crypto";
import { ulid } from "ulid";
import { env } from "./env";

/**
 * Composition root (D19): the only place that picks concrete adapters, shared
 * by the public site and the admin. Storage (Vercel Blob), email (Resend),
 * GitHub and analytics providers are swapped in here; nothing else changes.
 * The one adapter each app picks itself is the cache invalidator: the public
 * site expires its own cache, the admin asks the public site to.
 */
export function createContainer({ cache }: { cache: CacheInvalidator }): PortfolioDeps {
  const db = getDb();
  return {
    repos: drizzleRepos(db),
    cache,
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
    analytics: analyticsSources(db),
    analyticsStore: new DrizzleAnalyticsStore(db),
    deployProviders: deployProviders(),
    repoProvider: new GitHubRepoProvider(env.GITHUB_OWNER_LOGIN),
    imageFetcher: new GitHubImageFetcher(),
    newId: ulid,
    randomCode: randomBackupCode,
    ownerEmail: env.OWNER_EMAIL,
    analyticsSecret: env.ANALYTICS_SECRET,
  };
}

/** Own events always; Umami only once its website id and API user are configured. */
function analyticsSources(db: Db) {
  const own = new DrizzleOwnAnalytics(db);
  if (!env.UMAMI_WEBSITE_ID || !env.UMAMI_API_USERNAME || !env.UMAMI_API_PASSWORD) return [own];
  return [
    own,
    new UmamiAnalytics({
      baseUrl: env.UMAMI_URL,
      websiteId: env.UMAMI_WEBSITE_ID,
      username: env.UMAMI_API_USERNAME,
      password: env.UMAMI_API_PASSWORD,
    }),
  ];
}

/** One database client per server instance, shared by the SDK and Better Auth. */
let db: Db | undefined;
/** Tables for the few admin reads the SDK has no method for (translation status). */
export const tables = schema;
export const getDb = () =>
  (db ??= createDb({ url: env.DATABASE_URL, authToken: env.DATABASE_AUTH_TOKEN }));

/** The audit log, for the rare entry an app writes itself (a failed public cache refresh). */
export const auditLog = () => new DrizzleAuditLog(getDb());

/**
 * Local uploads for development and e2e. Both apps run from apps/<name>, so the
 * default folder is the repo root's .uploads: the admin writes there and the
 * public site serves it from /uploads.
 */
export const localUploads = () =>
  !env.PRODUCTION || process.env.E2E === "1"
    ? new LocalFsStorage(env.UPLOADS_DIR ?? resolve(process.cwd(), "../../.uploads"))
    : null;

/** Vercel Blob when configured; local disk outside production; else a clear refusal. */
function storage() {
  if (env.BLOB_READ_WRITE_TOKEN) return new VercelBlobStorage(env.BLOB_READ_WRITE_TOKEN);
  return localUploads() ?? unconfiguredStorage;
}

/**
 * The owner's GitHub OAuth token, for the import and the daily sync. Read from
 * Better Auth's account row (stored encrypted, D39) and decrypted here, so
 * cron jobs work without a browser session. Null when the owner hasn't signed
 * in yet; the GitHub adapter then falls back to the public API.
 */
export async function githubToken(): Promise<string | null> {
  const sealed = await githubAccessTokenEnc(getDb(), env.OWNER_GITHUB_ID);
  if (!sealed) return null;
  try {
    return await symmetricDecrypt({ key: env.BETTER_AUTH_SECRET, data: sealed });
  } catch {
    return null;
  }
}
