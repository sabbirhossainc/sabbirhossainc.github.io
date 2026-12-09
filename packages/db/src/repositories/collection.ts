import type {
  AuditReader,
  AuditRecord,
  CollectionKind,
  CollectionRepository,
  CollectionRow,
  Locale,
  Page,
} from "@portfolio/portfolio-sdk";
import { COLLECTION_PARENT, COLLECTION_TEXT, pickForAdmin } from "@portfolio/portfolio-sdk";
import { asc, count, desc, eq, max, type SQL } from "drizzle-orm";
import type { SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core";
import { ulid } from "ulid";
import type { Db } from "../client";
import * as s from "../schema";
import { translationsFor } from "./_util";

type Base = SQLiteTable & { id: SQLiteColumn; sort: SQLiteColumn; visible: SQLiteColumn };
type I18n = SQLiteTable & { id: SQLiteColumn; locale: SQLiteColumn };
type Row = Record<string, unknown> & { id: string; visible: boolean; sort: number };

const TABLES: Record<CollectionKind, { base: Base; i18n?: I18n }> = {
  social_link: { base: s.socialLink },
  education: { base: s.education, i18n: s.educationI18n },
  skill_group: { base: s.skillGroup, i18n: s.skillGroupI18n },
  skill: { base: s.skill },
  testimonial: { base: s.testimonial, i18n: s.testimonialI18n },
  video: { base: s.video },
  talk: { base: s.talk },
  course: { base: s.course },
  lesson: { base: s.lesson },
  award: { base: s.award },
  press: { base: s.pressMention },
  community: { base: s.communityRole },
};

const strip = ({ createdAt: _c, updatedAt: _u, ...rest }: Record<string, unknown>) => rest;

/** Splits parsed input into base columns and translated text for one locale. */
function split(kind: CollectionKind, data: Record<string, unknown>) {
  const textKeys = COLLECTION_TEXT[kind];
  if (!textKeys) return { base: data, text: null, locale: null };
  const base: Record<string, unknown> = {};
  const text: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (k === "locale") continue;
    (textKeys.includes(k) ? text : base)[k] = v;
  }
  return { base, text, locale: data.locale as Locale };
}

/** One generic adapter over the simple tables (see CollectionRepository). */
export class DrizzleCollectionRepo implements CollectionRepository {
  constructor(private db: Db) {}

  private parentFilter(kind: CollectionKind, parentId: string | null | undefined): SQL | undefined {
    const p = COLLECTION_PARENT[kind];
    if (!p || !parentId) return undefined;
    const col = (TABLES[kind].base as unknown as Record<string, SQLiteColumn>)[p.key]!;
    return eq(col, parentId);
  }

  private async withText(kind: CollectionKind, rows: Row[], locale: Locale) {
    const { i18n } = TABLES[kind];
    if (!i18n || !rows.length) return rows as CollectionRow[];
    const tr = await translationsFor<
      Record<string, unknown> & { id: string; locale: Locale; visible: boolean }
    >(
      this.db,
      i18n,
      rows.map((r) => r.id),
    );
    return rows.map((r) => {
      const picked = pickForAdmin(tr.get(r.id) ?? [], locale);
      if (!picked) return { ...r, locale, fallback: true } as CollectionRow;
      const { id: _i, locale: l, visible: _v, updatedAt: _u, ...text } = picked.row;
      return { ...r, ...text, locale: l, fallback: picked.fallback } as CollectionRow;
    });
  }

  async list(kind: CollectionKind, o: { locale: Locale; parentId?: string | null }) {
    const { base } = TABLES[kind];
    const rows = (await this.db
      .select()
      .from(base)
      .where(this.parentFilter(kind, o.parentId))
      .orderBy(asc(base.sort))) as unknown as Row[];
    return this.withText(kind, rows.map(strip) as Row[], o.locale);
  }

  async get(kind: CollectionKind, id: string, locale: Locale) {
    const { base } = TABLES[kind];
    const [row] = (await this.db.select().from(base).where(eq(base.id, id))) as unknown as Row[];
    if (!row) return null;
    const [out] = await this.withText(kind, [strip(row) as Row], locale);
    return out ?? null;
  }

  async create(kind: CollectionKind, data: Record<string, unknown>) {
    const { base: table, i18n } = TABLES[kind];
    const { base, text, locale } = split(kind, data);
    const id = ulid();
    await this.db.transaction(async (tx) => {
      const [m] = await tx
        .select({ v: max(table.sort) })
        .from(table)
        .where(this.parentFilter(kind, base[COLLECTION_PARENT[kind]?.key ?? ""] as string));
      await tx.insert(table).values({ ...base, id, sort: Number(m?.v ?? -1) + 1 } as never);
      if (i18n && text) await tx.insert(i18n).values({ ...text, id, locale } as never);
    });
    return id;
  }

  async update(kind: CollectionKind, id: string, data: Record<string, unknown>) {
    const { base: table, i18n } = TABLES[kind];
    const { base, text, locale } = split(kind, data);
    let found = false;
    await this.db.transaction(async (tx) => {
      const r = await tx
        .update(table)
        .set({ ...base, updatedAt: new Date() } as never)
        .where(eq(table.id, id));
      found = r.rowsAffected > 0;
      if (found && i18n && text)
        await tx
          .insert(i18n)
          .values({ ...text, id, locale } as never)
          .onConflictDoUpdate({
            target: [i18n.id, i18n.locale],
            set: { ...text, updatedAt: new Date() } as never,
          });
    });
    return found;
  }

  async remove(kind: CollectionKind, id: string) {
    const { base } = TABLES[kind];
    const r = await this.db.delete(base).where(eq(base.id, id));
    return r.rowsAffected > 0;
  }
}

export class DrizzleAuditReader implements AuditReader {
  constructor(private db: Db) {}
  async list(q: { limit: number; offset: number; entity?: string }): Promise<Page<AuditRecord>> {
    const where = q.entity ? eq(s.auditLog.entity, q.entity) : undefined;
    const [rows, [c]] = await Promise.all([
      this.db
        .select()
        .from(s.auditLog)
        .where(where)
        .orderBy(desc(s.auditLog.at), desc(s.auditLog.id))
        .limit(q.limit)
        .offset(q.offset),
      this.db.select({ n: count() }).from(s.auditLog).where(where),
    ]);
    return {
      items: rows.map((r) => ({
        id: r.id,
        at: r.at,
        actorId: r.actorId,
        action: r.action,
        entity: r.entity,
        entityId: r.entityId,
        diff: r.diffJson ?? null,
      })),
      total: c?.n ?? 0,
      limit: q.limit,
      offset: q.offset,
    };
  }
}
