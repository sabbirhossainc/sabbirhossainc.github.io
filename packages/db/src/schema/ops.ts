import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { id, LOCALES, timestamps } from "./_columns";
import { session, user } from "./auth";

export const contactMessage = sqliteTable(
  "contact_message",
  {
    id: id(),
    name: text().notNull(),
    email: text().notNull(),
    subject: text().notNull().default(""),
    body: text().notNull(),
    status: text({ enum: ["new", "read", "archived", "spam"] })
      .notNull()
      .default("new"),
    spamReasonsJson: text("spam_reasons_json", { mode: "json" })
      .$type<string[]>()
      .notNull()
      .default([]),
    ipHash: text("ip_hash"),
    ...timestamps,
  },
  (t) => [index("contact_status_created").on(t.status, t.createdAt)],
);

/** No IPs and no cookies; rows kept 90 days, then only the daily rollup remains. */
export const analyticsEvent = sqliteTable(
  "analytics_event",
  {
    id: id(),
    at: integer({ mode: "timestamp_ms" }).notNull(),
    type: text({
      enum: ["pageview", "read", "contact_submit", "resume_download", "outbound"],
    }).notNull(),
    path: text().notNull(),
    locale: text({ enum: LOCALES }).notNull().default("en"),
    refHost: text("ref_host"),
    country: text(),
    device: text(),
    browser: text(),
    visitorHash: text("visitor_hash").notNull(),
    sessionHash: text("session_hash").notNull(),
  },
  (t) => [index("analytics_event_at").on(t.at), index("analytics_event_path_at").on(t.path, t.at)],
);

export const analyticsDaily = sqliteTable(
  "analytics_daily",
  {
    day: text().notNull(), // "2026-12-09"
    path: text().notNull(),
    views: integer().notNull().default(0),
    visitors: integer().notNull().default(0),
    reads: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.path] })],
);

export const auditLog = sqliteTable(
  "audit_log",
  {
    id: id(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    action: text().notNull(),
    entity: text().notNull(),
    entityId: text("entity_id"),
    diffJson: text("diff_json", { mode: "json" }),
    ipHash: text("ip_hash"),
    at: integer({ mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [index("audit_at").on(t.at), index("audit_entity").on(t.entity, t.entityId)],
);

export const rateLimit = sqliteTable("rate_limit", {
  key: text().primaryKey(),
  count: integer().notNull().default(0),
  windowEnd: integer("window_end", { mode: "timestamp_ms" }).notNull(),
});

export const mfaTotp = sqliteTable("mfa_totp", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  secretEnc: text("secret_enc").notNull(),
  confirmedAt: integer("confirmed_at", { mode: "timestamp_ms" }),
  ...timestamps,
});

export const mfaBackupCode = sqliteTable("mfa_backup_code", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  codeHash: text("code_hash").notNull(),
  usedAt: integer("used_at", { mode: "timestamp_ms" }),
  createdAt: timestamps.createdAt,
});

export const mfaPasskey = sqliteTable("mfa_passkey", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  credentialId: text("credential_id").notNull().unique(),
  publicKey: text("public_key").notNull(),
  counter: integer().notNull().default(0),
  transports: text(),
  name: text().notNull().default("Passkey"),
  ...timestamps,
});

export const sessionMfa = sqliteTable("session_mfa", {
  sessionId: text("session_id")
    .primaryKey()
    .references(() => session.id, { onDelete: "cascade" }),
  method: text({ enum: ["totp", "passkey", "backup_code"] }).notNull(),
  verifiedAt: integer("verified_at", { mode: "timestamp_ms" }).notNull(),
});

/** Vercel and Netlify tokens, AES-256-GCM. GitHub's token lives in account, encrypted. */
export const integrationToken = sqliteTable("integration_token", {
  id: id(),
  provider: text({ enum: ["vercel", "netlify"] }).notNull(),
  tokenEnc: text("token_enc").notNull(),
  last4: text().notNull(),
  scopeNote: text("scope_note").notNull().default(""),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
  lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" }),
  ...timestamps,
});
