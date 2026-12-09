import type {
  Article,
  ArticleReader,
  ArticleSummary,
  ArticleText,
  ArticleWriter,
  Locale,
  Localized,
  NewArticle,
  Page,
  PublishStatus,
  ReadOpts,
} from "@portfolio/portfolio-sdk";
import { localize, pickForAdmin, pickTranslation } from "@portfolio/portfolio-sdk";
import { and, eq, inArray, lte, ne } from "drizzle-orm";
import { ulid } from "ulid";
import type { Db } from "../client";
import * as s from "../schema";
import { textOf, translationsFor } from "./_util";

type Row = typeof s.article.$inferSelect;
type Tr = typeof s.articleI18n.$inferSelect;

const isLive = (t: Tr, now: Date) =>
  t.status === "published" && t.visible && !!t.publishedAt && t.publishedAt <= now;

const textCols = (t: ArticleText) => ({
  title: t.title,
  excerpt: t.excerpt,
  bodyMd: t.bodyMd,
  status: t.status,
  publishedAt: t.publishedAt,
  readingMin: t.readingMin,
  visible: t.visible,
});

export class DrizzleArticleRepo implements ArticleReader, ArticleWriter {
  constructor(private db: Db) {}

  private async tagsFor(ids: string[]): Promise<Map<string, string[]>> {
    const out = new Map<string, string[]>();
    if (!ids.length) return out;
    const rows = await this.db
      .select({ articleId: s.articleTag.articleId, slug: s.tag.slug })
      .from(s.articleTag)
      .innerJoin(s.tag, eq(s.tag.id, s.articleTag.tagId))
      .where(inArray(s.articleTag.articleId, ids));
    for (const r of rows) out.set(r.articleId, [...(out.get(r.articleId) ?? []), r.slug].sort());
    return out;
  }

  /** Loads articles with translations and tags, then picks a translation per row. */
  private async build(
    rows: Row[],
    locale: Locale,
    choose: (list: Tr[]) => { row: Tr; fallback: boolean } | null,
  ): Promise<Localized<Article>[]> {
    const ids = rows.map((r) => r.id);
    const [tr, tags] = await Promise.all([
      translationsFor<Tr>(this.db, s.articleI18n, ids),
      this.tagsFor(ids),
    ]);
    return rows.flatMap(({ createdAt: _c, updatedAt: _u, ...base }) => {
      const chosen = choose(tr.get(base.id) ?? []);
      if (!chosen) return [];
      const row = { ...textOf(chosen.row), visible: true };
      return [
        localize(
          { ...base, tags: tags.get(base.id) ?? [] },
          { row, fallback: chosen.fallback },
          locale,
        ),
      ];
    });
  }

  async listPublished(
    locale: Locale,
    q: { limit?: number; offset?: number; tag?: string; now: Date },
  ): Promise<Page<Localized<ArticleSummary>>> {
    let rows = await this.db.select().from(s.article).where(eq(s.article.visible, true));
    if (q.tag) {
      const tagged = await this.tagsFor(rows.map((r) => r.id));
      rows = rows.filter((r) => tagged.get(r.id)?.includes(q.tag!));
    }
    const all = (
      await this.build(rows, locale, (l) =>
        pickTranslation(
          l.filter((t) => isLive(t, q.now)),
          locale,
        ),
      )
    )
      .sort((a, b) => b.publishedAt!.getTime() - a.publishedAt!.getTime())
      .map(({ bodyMd: _b, ...summary }) => summary);
    const limit = q.limit ?? 20;
    const offset = q.offset ?? 0;
    return { items: all.slice(offset, offset + limit), total: all.length, limit, offset };
  }

  async findPublishedBySlug(slug: string, locale: Locale, now: Date) {
    const rows = await this.db
      .select()
      .from(s.article)
      .where(and(eq(s.article.slug, slug), eq(s.article.visible, true)))
      .limit(1);
    return (
      (
        await this.build(rows, locale, (l) =>
          pickTranslation(
            l.filter((t) => isLive(t, now)),
            locale,
          ),
        )
      )[0] ?? null
    );
  }

  async findById(id: string, o: ReadOpts) {
    const where = o.includeHidden
      ? eq(s.article.id, id)
      : and(eq(s.article.id, id), eq(s.article.visible, true));
    const rows = await this.db.select().from(s.article).where(where).limit(1);
    const choose = (l: Tr[]) =>
      o.includeHidden ? pickForAdmin(l, o.locale) : pickTranslation(l, o.locale);
    return (await this.build(rows, o.locale, choose))[0] ?? null;
  }

  async listAll(o: ReadOpts) {
    const rows = await this.db
      .select()
      .from(s.article)
      .where(o.includeHidden ? undefined : eq(s.article.visible, true));
    return (await this.build(rows, o.locale, (l) => pickForAdmin(l, o.locale))).map(
      ({ bodyMd: _b, ...x }) => x,
    );
  }

  async slugExists(slug: string, exceptId?: string) {
    const [r] = await this.db
      .select({ id: s.article.id })
      .from(s.article)
      .where(
        exceptId
          ? and(eq(s.article.slug, slug), ne(s.article.id, exceptId))
          : eq(s.article.slug, slug),
      )
      .limit(1);
    return !!r;
  }

  async dueScheduled(now: Date) {
    return this.db
      .select({ id: s.articleI18n.id, locale: s.articleI18n.locale, slug: s.article.slug })
      .from(s.articleI18n)
      .innerJoin(s.article, eq(s.article.id, s.articleI18n.id))
      .where(and(eq(s.articleI18n.status, "scheduled"), lte(s.articleI18n.publishedAt, now)));
  }

  async create(base: NewArticle, locale: Locale, t: ArticleText, tags: string[]) {
    const id = ulid();
    await this.db.transaction(async (tx) => {
      await tx.insert(s.article).values({ id, ...base });
      await tx.insert(s.articleI18n).values({ id, locale, ...textCols(t) });
    });
    await this.setTags(id, tags);
    return id;
  }

  async updateBase(id: string, patch: Partial<NewArticle>) {
    if (Object.keys(patch).length)
      await this.db.update(s.article).set(patch).where(eq(s.article.id, id));
  }

  async upsertText(id: string, locale: Locale, t: ArticleText) {
    await this.db
      .insert(s.articleI18n)
      .values({ id, locale, ...textCols(t) })
      .onConflictDoUpdate({
        target: [s.articleI18n.id, s.articleI18n.locale],
        set: { ...textCols(t), updatedAt: new Date() },
      });
  }

  /** Tags are created on first use; slugs double as names until renamed in the admin. */
  async setTags(id: string, tags: string[]) {
    const unique = [...new Set(tags)];
    await this.db.transaction(async (tx) => {
      await tx.delete(s.articleTag).where(eq(s.articleTag.articleId, id));
      if (!unique.length) return;
      await tx
        .insert(s.tag)
        .values(unique.map((slug) => ({ id: ulid(), slug, name: slug })))
        .onConflictDoNothing({ target: s.tag.slug });
      const rows = await tx.select({ id: s.tag.id }).from(s.tag).where(inArray(s.tag.slug, unique));
      await tx.insert(s.articleTag).values(rows.map((r) => ({ articleId: id, tagId: r.id })));
    });
  }

  async setStatus(id: string, locale: Locale, status: PublishStatus, publishedAt: Date | null) {
    await this.db
      .update(s.articleI18n)
      .set({ status, publishedAt, updatedAt: new Date() })
      .where(and(eq(s.articleI18n.id, id), eq(s.articleI18n.locale, locale)));
  }

  async remove(id: string) {
    await this.db.delete(s.article).where(eq(s.article.id, id));
  }
}
