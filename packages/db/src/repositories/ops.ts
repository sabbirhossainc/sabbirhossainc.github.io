import type {
  AuditEntry,
  AuditLog,
  ContactMessage,
  EventSink,
  Flag,
  FlagRepository,
  FlagState,
  InboxRepository,
  ListKind,
  ListOrdering,
  Media,
  MediaInput,
  MediaRepository,
  MessageStatus,
  MfaRepository,
  PasskeyCredential,
  PasskeyRecord,
  RateLimiter,
  SectionRepository,
  SettingRepository,
  TrackedEvent,
} from "@portfolio/portfolio-sdk";
import { and, asc, count, desc, eq, inArray, isNull } from "drizzle-orm";
import type { SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core";
import { ulid } from "ulid";
import type { Db } from "../client";
import * as s from "../schema";

export class DrizzleFlagRepo implements FlagRepository {
  constructor(private db: Db) {}
  async list(): Promise<Flag[]> {
    const rows = await this.db.select().from(s.featureFlag).orderBy(asc(s.featureFlag.key));
    return rows.map(({ key, state, note }) => ({ key, state, note }));
  }
  async get(key: string): Promise<Flag | null> {
    const [r] = await this.db.select().from(s.featureFlag).where(eq(s.featureFlag.key, key));
    return r ? { key: r.key, state: r.state, note: r.note } : null;
  }
  async set(key: string, state: FlagState, note: string) {
    await this.db
      .insert(s.featureFlag)
      .values({ key, state, note })
      .onConflictDoUpdate({
        target: s.featureFlag.key,
        set: { state, note, updatedAt: new Date() },
      });
  }
}

type Orderable = SQLiteTable & { visible: SQLiteColumn; sort: SQLiteColumn };
const LISTS: Record<ListKind | "section", { table: Orderable; id: SQLiteColumn }> = {
  section: { table: s.section, id: s.section.key },
  social_link: { table: s.socialLink, id: s.socialLink.id },
  experience: { table: s.experience, id: s.experience.id },
  education: { table: s.education, id: s.education.id },
  skill_group: { table: s.skillGroup, id: s.skillGroup.id },
  skill: { table: s.skill, id: s.skill.id },
  project: { table: s.project, id: s.project.id },
  article: { table: s.article, id: s.article.id },
  testimonial: { table: s.testimonial, id: s.testimonial.id },
  video: { table: s.video, id: s.video.id },
  talk: { table: s.talk, id: s.talk.id },
  course: { table: s.course, id: s.course.id },
  lesson: { table: s.lesson, id: s.lesson.id },
  award: { table: s.award, id: s.award.id },
  press: { table: s.pressMention, id: s.pressMention.id },
  community: { table: s.communityRole, id: s.communityRole.id },
};

export class DrizzleSectionRepo implements SectionRepository, ListOrdering {
  constructor(private db: Db) {}

  async list(page: string, o: { includeHidden?: boolean }) {
    const rows = await this.db
      .select()
      .from(s.section)
      .where(
        o.includeHidden
          ? eq(s.section.page, page)
          : and(eq(s.section.page, page), eq(s.section.visible, true)),
      )
      .orderBy(asc(s.section.sort));
    return rows.map(({ createdAt: _c, updatedAt: _u, ...x }) => x);
  }

  async setVisible(list: ListKind | "section", id: string, visible: boolean) {
    const { table, id: col } = LISTS[list];
    const r = await this.db
      .update(table)
      .set({ visible } as never)
      .where(eq(col, id));
    return r.rowsAffected > 0;
  }

  async reorder(list: ListKind | "section", ids: string[]) {
    const { table, id: col } = LISTS[list];
    await this.db.transaction(async (tx) => {
      for (const [i, id] of ids.entries())
        await tx
          .update(table)
          .set({ sort: i } as never)
          .where(eq(col, id));
    });
  }
}

export class DrizzleSettingRepo implements SettingRepository {
  constructor(private db: Db) {}
  async get<T>(key: string) {
    const [r] = await this.db.select().from(s.setting).where(eq(s.setting.key, key));
    return (r ? r.value : null) as T | null;
  }
  async set(key: string, value: unknown) {
    await this.db
      .insert(s.setting)
      .values({ key, value })
      .onConflictDoUpdate({ target: s.setting.key, set: { value, updatedAt: new Date() } });
  }
  async all() {
    const rows = await this.db.select().from(s.setting);
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }
}

const toMedia = ({ updatedAt: _u, ...m }: typeof s.media.$inferSelect): Media => m;

export class DrizzleMediaRepo implements MediaRepository {
  constructor(private db: Db) {}
  async create(i: MediaInput) {
    const [r] = await this.db
      .insert(s.media)
      .values({ id: ulid(), ...i })
      .returning();
    return toMedia(r!);
  }
  async findById(id: string) {
    const [r] = await this.db.select().from(s.media).where(eq(s.media.id, id));
    return r ? toMedia(r) : null;
  }
  async findMany(ids: string[]) {
    if (!ids.length) return [];
    return (await this.db.select().from(s.media).where(inArray(s.media.id, ids))).map(toMedia);
  }
  async list(q: { limit: number; offset: number }) {
    const [rows, [c]] = await Promise.all([
      this.db
        .select()
        .from(s.media)
        .orderBy(desc(s.media.createdAt))
        .limit(q.limit)
        .offset(q.offset),
      this.db.select({ n: count() }).from(s.media),
    ]);
    return { items: rows.map(toMedia), total: c?.n ?? 0, ...q };
  }
  async updateAlt(id: string, alt: string) {
    await this.db.update(s.media).set({ alt }).where(eq(s.media.id, id));
  }
  async remove(id: string) {
    const [r] = await this.db.delete(s.media).where(eq(s.media.id, id)).returning();
    return r ? toMedia(r) : null;
  }
}

const toMessage = ({
  spamReasonsJson,
  updatedAt: _u,
  ...m
}: typeof s.contactMessage.$inferSelect): ContactMessage => ({
  ...m,
  spamReasons: spamReasonsJson,
});

export class DrizzleInboxRepo implements InboxRepository {
  constructor(private db: Db) {}
  async create(m: Omit<ContactMessage, "id" | "createdAt">) {
    const id = ulid();
    const { spamReasons, ...rest } = m;
    await this.db.insert(s.contactMessage).values({ id, ...rest, spamReasonsJson: spamReasons });
    return id;
  }
  async list(q: { status?: MessageStatus; limit: number; offset: number }) {
    const where = q.status ? eq(s.contactMessage.status, q.status) : undefined;
    const [rows, [c]] = await Promise.all([
      this.db
        .select()
        .from(s.contactMessage)
        .where(where)
        .orderBy(desc(s.contactMessage.createdAt), desc(s.contactMessage.id))
        .limit(q.limit)
        .offset(q.offset),
      this.db.select({ n: count() }).from(s.contactMessage).where(where),
    ]);
    return { items: rows.map(toMessage), total: c?.n ?? 0, limit: q.limit, offset: q.offset };
  }
  async findById(id: string) {
    const [r] = await this.db.select().from(s.contactMessage).where(eq(s.contactMessage.id, id));
    return r ? toMessage(r) : null;
  }
  async setStatus(id: string, status: MessageStatus) {
    const r = await this.db
      .update(s.contactMessage)
      .set({ status })
      .where(eq(s.contactMessage.id, id));
    return r.rowsAffected > 0;
  }
  async countByStatus(status: MessageStatus) {
    const [c] = await this.db
      .select({ n: count() })
      .from(s.contactMessage)
      .where(eq(s.contactMessage.status, status));
    return c?.n ?? 0;
  }
}

export class DrizzleMfaRepo implements MfaRepository {
  constructor(private db: Db) {}
  async getTotp(userId: string) {
    const [r] = await this.db.select().from(s.mfaTotp).where(eq(s.mfaTotp.userId, userId));
    return r ? { secretSealed: r.secretEnc, confirmedAt: r.confirmedAt } : null;
  }
  async saveTotp(userId: string, secretSealed: string) {
    await this.db
      .insert(s.mfaTotp)
      .values({ userId, secretEnc: secretSealed })
      .onConflictDoUpdate({
        target: s.mfaTotp.userId,
        set: { secretEnc: secretSealed, confirmedAt: null, updatedAt: new Date() },
      });
  }
  async confirmTotp(userId: string, at: Date) {
    await this.db.update(s.mfaTotp).set({ confirmedAt: at }).where(eq(s.mfaTotp.userId, userId));
  }
  async replaceBackupCodes(userId: string, hashes: string[]) {
    await this.db.transaction(async (tx) => {
      await tx.delete(s.mfaBackupCode).where(eq(s.mfaBackupCode.userId, userId));
      if (hashes.length)
        await tx
          .insert(s.mfaBackupCode)
          .values(hashes.map((codeHash) => ({ id: ulid(), userId, codeHash })));
    });
  }
  async unusedBackupCodes(userId: string) {
    const rows = await this.db
      .select({ id: s.mfaBackupCode.id, hash: s.mfaBackupCode.codeHash })
      .from(s.mfaBackupCode)
      .where(and(eq(s.mfaBackupCode.userId, userId), isNull(s.mfaBackupCode.usedAt)));
    return rows;
  }
  /** Conditional update: two racing requests can't both use one code. */
  async useBackupCode(id: string, at: Date) {
    const r = await this.db
      .update(s.mfaBackupCode)
      .set({ usedAt: at })
      .where(and(eq(s.mfaBackupCode.id, id), isNull(s.mfaBackupCode.usedAt)));
    return r.rowsAffected > 0;
  }
  async markSession(sessionId: string, method: "totp" | "passkey" | "backup_code", at: Date) {
    await this.db
      .insert(s.sessionMfa)
      .values({ sessionId, method, verifiedAt: at })
      .onConflictDoUpdate({ target: s.sessionMfa.sessionId, set: { method, verifiedAt: at } });
  }
  async sessionFactor(sessionId: string) {
    const [r] = await this.db
      .select()
      .from(s.sessionMfa)
      .where(eq(s.sessionMfa.sessionId, sessionId));
    return r ? { method: r.method, verifiedAt: r.verifiedAt } : null;
  }
  async githubAccountId(userId: string) {
    const [r] = await this.db
      .select({ id: s.account.accountId })
      .from(s.account)
      .where(and(eq(s.account.userId, userId), eq(s.account.providerId, "github")));
    return r?.id ?? null;
  }
  async listPasskeys(userId: string) {
    const rows = await this.db
      .select()
      .from(s.mfaPasskey)
      .where(eq(s.mfaPasskey.userId, userId))
      .orderBy(asc(s.mfaPasskey.createdAt), asc(s.mfaPasskey.id));
    return rows.map(toPasskey);
  }
  async findPasskey(credentialId: string) {
    const [r] = await this.db
      .select()
      .from(s.mfaPasskey)
      .where(eq(s.mfaPasskey.credentialId, credentialId));
    return r ? toPasskey(r) : null;
  }
  async addPasskey(userId: string, p: PasskeyCredential & { id: string; name: string }) {
    await this.db.insert(s.mfaPasskey).values({
      id: p.id,
      userId,
      credentialId: p.credentialId,
      publicKey: p.publicKey,
      counter: p.counter,
      transports: JSON.stringify(p.transports),
      name: p.name,
    });
  }
  async updatePasskeyCounter(id: string, counter: number) {
    await this.db
      .update(s.mfaPasskey)
      .set({ counter, updatedAt: new Date() })
      .where(eq(s.mfaPasskey.id, id));
  }
  async removePasskey(userId: string, id: string) {
    const r = await this.db
      .delete(s.mfaPasskey)
      .where(and(eq(s.mfaPasskey.id, id), eq(s.mfaPasskey.userId, userId)));
    return r.rowsAffected > 0;
  }
}

function toPasskey(r: typeof s.mfaPasskey.$inferSelect): PasskeyRecord {
  let transports: string[] = [];
  try {
    const t: unknown = JSON.parse(r.transports ?? "[]");
    if (Array.isArray(t)) transports = t.filter((x): x is string => typeof x === "string");
  } catch {
    // A malformed list only loses the browser hint, not the passkey.
  }
  return {
    id: r.id,
    userId: r.userId,
    credentialId: r.credentialId,
    publicKey: r.publicKey,
    counter: r.counter,
    transports,
    name: r.name,
    createdAt: r.createdAt,
  };
}

export class DrizzleAuditLog implements AuditLog {
  constructor(private db: Db) {}
  async record(e: AuditEntry) {
    await this.db.insert(s.auditLog).values({
      id: ulid(),
      actorId: e.actorId,
      action: e.action,
      entity: e.entity,
      entityId: e.entityId ?? null,
      diffJson: e.diff ?? null,
      ipHash: e.ipHash ?? null,
    });
  }
}

/** Fixed-window limiter in the database, so it holds across serverless instances. */
export class DrizzleRateLimiter implements RateLimiter {
  constructor(
    private db: Db,
    private now: () => Date = () => new Date(),
  ) {}
  async consume(key: string, max: number, windowMs: number) {
    const now = this.now();
    const fresh = new Date(now.getTime() + windowMs);
    return this.db.transaction(async (tx) => {
      const [r] = await tx.select().from(s.rateLimit).where(eq(s.rateLimit.key, key));
      if (!r || r.windowEnd <= now) {
        await tx
          .insert(s.rateLimit)
          .values({ key, count: 1, windowEnd: fresh })
          .onConflictDoUpdate({ target: s.rateLimit.key, set: { count: 1, windowEnd: fresh } });
        return true;
      }
      await tx
        .update(s.rateLimit)
        .set({ count: r.count + 1 })
        .where(eq(s.rateLimit.key, key));
      return r.count + 1 <= max;
    });
  }
  async reset(key: string) {
    await this.db.delete(s.rateLimit).where(eq(s.rateLimit.key, key));
  }
}

export class DrizzleEventSink implements EventSink {
  constructor(private db: Db) {}
  async record(e: TrackedEvent) {
    await this.db.insert(s.analyticsEvent).values({ id: ulid(), ...e });
  }
}
