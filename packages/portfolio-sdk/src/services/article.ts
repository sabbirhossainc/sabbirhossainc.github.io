import type { Article, ArticleSummary, ListQuery, Page } from "../domain/entities";
import { DomainError, notFound } from "../domain/errors";
import type { Locale, Localized } from "../domain/locale";
import type { Owner } from "../domain/owner";
import type { ArticleReader, ArticleText, ArticleWriter } from "../ports/repositories";
import { ArticleInput } from "../schemas";
import { afterWrite, type Shared, Tags } from "./shared";

/** About 200 words a minute; at least one minute for anything with words. */
export const readingMinutes = (md: string) => {
  const words = md.trim().split(/\s+/).filter(Boolean).length;
  return words === 0 ? 0 : Math.max(1, Math.round(words / 200));
};

export class ArticleService {
  constructor(private d: Shared & { reader: ArticleReader; writer: ArticleWriter }) {}

  list(locale: Locale, q: ListQuery = {}): Promise<Page<Localized<ArticleSummary>>> {
    return this.d.reader.listPublished(locale, {
      limit: Math.min(q.limit ?? 20, 50),
      offset: q.offset ?? 0,
      ...(q.tag ? { tag: q.tag } : {}),
      now: this.d.clock.now(),
    });
  }

  async bySlug(slug: string, locale: Locale): Promise<Localized<Article>> {
    const a = await this.d.reader.findPublishedBySlug(slug, locale, this.d.clock.now());
    if (!a) throw notFound("Article");
    return a;
  }

  // ---- admin ----
  async byId(id: string, locale: Locale): Promise<Localized<Article>> {
    const a = await this.d.reader.findById(id, { locale, includeHidden: true });
    if (!a) throw notFound("Article");
    return a;
  }

  listAll(locale: Locale): Promise<Localized<ArticleSummary>[]> {
    return this.d.reader.listAll({ locale, includeHidden: true });
  }

  private text(v: ArticleInput): ArticleText {
    const now = this.d.clock.now();
    return {
      title: v.title,
      excerpt: v.excerpt,
      bodyMd: v.bodyMd,
      status: v.status,
      publishedAt:
        v.status === "published"
          ? (v.publishAt ?? now)
          : v.status === "scheduled"
            ? v.publishAt
            : null,
      readingMin: readingMinutes(v.bodyMd),
      visible: true,
    };
  }

  async create(owner: Owner, raw: unknown): Promise<string> {
    const v = ArticleInput.parse(raw);
    if (await this.d.reader.slugExists(v.slug))
      throw new DomainError("CONFLICT", "That slug is already used", { slug: ["Already used"] });
    const id = await this.d.writer.create(
      {
        slug: v.slug,
        source: v.source,
        publisher: v.publisher,
        externalUrl: v.externalUrl,
        coverId: null,
      },
      v.locale,
      this.text(v),
      v.tags,
    );
    await afterWrite(this.d, owner, "article.create", "article", id, [Tags.articles]);
    return id;
  }

  /** Saves one language of an article; other languages are untouched. */
  async update(owner: Owner, id: string, raw: unknown): Promise<void> {
    const v = ArticleInput.parse(raw);
    const cur = await this.d.reader.findById(id, { locale: v.locale, includeHidden: true });
    if (!cur) throw notFound("Article");
    if (v.slug !== cur.slug && (await this.d.reader.slugExists(v.slug, id)))
      throw new DomainError("CONFLICT", "That slug is already used", { slug: ["Already used"] });
    await this.d.writer.updateBase(id, {
      slug: v.slug,
      source: v.source,
      publisher: v.publisher,
      externalUrl: v.externalUrl,
    });
    const text = this.text(v);
    // Keep the first publish date when re-saving a published post.
    if (!cur.fallback && cur.status === "published" && v.status === "published" && !v.publishAt)
      text.publishedAt = cur.publishedAt;
    await this.d.writer.upsertText(id, v.locale, text);
    await this.d.writer.setTags(id, v.tags);
    await afterWrite(this.d, owner, "article.update", "article", id, [
      Tags.articles,
      Tags.article(cur.slug),
      Tags.article(v.slug),
    ]);
  }

  async unpublish(owner: Owner, id: string, locale: Locale): Promise<void> {
    const cur = await this.d.reader.findById(id, { locale, includeHidden: true });
    if (!cur || cur.fallback) throw notFound("Article");
    await this.d.writer.setStatus(id, locale, "draft", null);
    await afterWrite(this.d, owner, "article.unpublish", "article", id, [
      Tags.articles,
      Tags.article(cur.slug),
    ]);
  }

  async remove(owner: Owner, id: string): Promise<void> {
    const cur = await this.d.reader.findById(id, { locale: "en", includeHidden: true });
    if (!cur) throw notFound("Article");
    await this.d.writer.remove(id);
    await afterWrite(this.d, owner, "article.delete", "article", id, [
      Tags.articles,
      Tags.article(cur.slug),
    ]);
  }

  /** Cron: publishes scheduled translations whose time has come. */
  async publishDue(): Promise<number> {
    const now = this.d.clock.now();
    const due = await this.d.reader.dueScheduled(now);
    for (const a of due) {
      const cur = await this.d.reader.findById(a.id, { locale: a.locale, includeHidden: true });
      await this.d.writer.setStatus(a.id, a.locale, "published", cur?.publishedAt ?? now);
      await afterWrite(this.d, null, "article.publish_scheduled", "article", a.id, [
        Tags.articles,
        Tags.article(a.slug),
      ]);
    }
    return due.length;
  }
}
