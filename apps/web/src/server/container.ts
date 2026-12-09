import "server-only";
import { createDb } from "@portfolio/db";
import {
  DrizzleAuditLog,
  DrizzleEventSink,
  DrizzleRateLimiter,
  drizzleRepos,
} from "@portfolio/db/repositories";
import {
  AesGcmSecretBox,
  ConsoleEmail,
  nodeHasher,
  randomBackupCode,
  ResendEmail,
  TurnstileCheck,
  unconfiguredOtp,
  unconfiguredRepos,
  unconfiguredStorage,
} from "@portfolio/integrations";
import { createPortfolioClient, systemClock, type PortfolioDeps } from "@portfolio/portfolio-sdk";
import { ulid } from "ulid";
import { NextCacheInvalidator } from "./cache";
import { env } from "./env";

/**
 * Composition root (D19): the only file that picks concrete adapters. Storage
 * (Vercel Blob), email (Resend), TOTP, GitHub and analytics providers are
 * swapped in here as their phases land; nothing else changes.
 */
export function createContainer(): PortfolioDeps {
  const db = createDb({ url: env.DATABASE_URL, authToken: env.DATABASE_AUTH_TOKEN });
  return {
    repos: drizzleRepos(db),
    cache: new NextCacheInvalidator(),
    audit: new DrizzleAuditLog(db),
    clock: systemClock,
    storage: unconfiguredStorage,
    email: env.RESEND_API_KEY
      ? new ResendEmail({ apiKey: env.RESEND_API_KEY, from: env.RESEND_FROM })
      : new ConsoleEmail(),
    limiter: new DrizzleRateLimiter(db),
    hasher: nodeHasher,
    box: new AesGcmSecretBox(env.SECRET_BOX_KEY),
    otp: unconfiguredOtp,
    events: new DrizzleEventSink(db),
    analytics: [],
    repoProvider: unconfiguredRepos,
    newId: ulid,
    randomCode: randomBackupCode,
    ownerEmail: env.OWNER_EMAIL,
    analyticsSecret: env.ANALYTICS_SECRET,
  };
}

/** Built lazily, once per server instance. */
export const sdk = createPortfolioClient(createContainer);

/** Server-side Turnstile check for the contact form. */
export const humanCheck = new TurnstileCheck(env.TURNSTILE_SECRET_KEY);
