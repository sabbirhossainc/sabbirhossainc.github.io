import type { Project } from "../domain/entities";
import { DomainError, notFound } from "../domain/errors";
import type { Locale, Localized } from "../domain/locale";
import type { Owner } from "../domain/owner";
import type { ProjectReader, ProjectWriter } from "../ports/repositories";
import { ProjectInput } from "../schemas";
import { afterWrite, type Shared, Tags } from "./shared";

/** Fields a GitHub sync may overwrite unless the owner has edited them. */
export const SYNCABLE_FIELDS = ["title", "summary", "liveUrl", "topics", "year"] as const;

export class ProjectService {
  constructor(private d: Shared & { reader: ProjectReader; writer: ProjectWriter }) {}

  /** Public archive: visible and published only. */
  async list(locale: Locale): Promise<Localized<Project>[]> {
    const rows = await this.d.reader.list({ locale });
    return rows.filter((p) => p.status === "published");
  }

  async featured(locale: Locale): Promise<Localized<Project>[]> {
    const rows = await this.d.reader.featured(locale);
    return rows.filter((p) => p.status === "published");
  }

  async bySlug(slug: string, locale: Locale): Promise<Localized<Project>> {
    const p = await this.d.reader.findBySlug(slug, { locale });
    if (!p || p.status !== "published") throw notFound("Project");
    return p;
  }

  // ---- admin ----
  listAll(locale: Locale): Promise<Localized<Project>[]> {
    return this.d.reader.list({ locale, includeHidden: true });
  }

  async byId(id: string, locale: Locale): Promise<Localized<Project>> {
    const p = await this.d.reader.findById(id, { locale, includeHidden: true });
    if (!p) throw notFound("Project");
    return p;
  }

  async create(owner: Owner, raw: unknown): Promise<string> {
    const v = ProjectInput.parse(raw);
    if (await this.d.reader.slugExists(v.slug))
      throw new DomainError("CONFLICT", "That slug is already used", { slug: ["Already used"] });
    const id = await this.d.writer.create(
      {
        slug: v.slug,
        year: v.year,
        liveUrl: v.liveUrl,
        sourceUrl: v.repoPrivate ? null : v.sourceUrl,
        repoPrivate: v.repoPrivate,
        origin: v.origin,
        coverId: v.coverId ?? null,
        featuredRank: null,
        status: v.status,
        sourceRepo: v.sourceRepo,
        homepageUrl: null,
        stars: 0,
        languages: {},
        topics: [],
        readmeMd: null,
        lockedFields: [],
        syncEnabled: v.origin === "github",
        deployProvider: v.deployProvider,
        deployUrl: null,
        deployProjectId: null,
        deployState: null,
        lastDeployedAt: null,
        visible: v.visible,
      },
      v.locale,
      { title: v.title, summary: v.summary, bodyMd: v.bodyMd, note: v.note, visible: true },
    );
    if (v.featuredRank) await this.d.writer.setFeaturedRank(id, v.featuredRank);
    await afterWrite(this.d, owner, "project.create", "project", id, [Tags.projects]);
    return id;
  }

  /**
   * Saves the form. Hand edits to a synced project's syncable fields are
   * locked so the next GitHub sync leaves them alone.
   */
  async update(owner: Owner, id: string, raw: unknown): Promise<void> {
    const v = ProjectInput.parse(raw);
    const cur = await this.d.reader.findById(id, { locale: v.locale, includeHidden: true });
    if (!cur) throw notFound("Project");
    if (v.slug !== cur.slug && (await this.d.reader.slugExists(v.slug, id)))
      throw new DomainError("CONFLICT", "That slug is already used", { slug: ["Already used"] });

    const locked = new Set(cur.lockedFields);
    if (cur.origin === "github" && !cur.fallback) {
      if (v.title !== cur.title) locked.add("title");
      if (v.summary !== cur.summary) locked.add("summary");
    }
    if (cur.origin === "github") {
      if (v.liveUrl !== cur.liveUrl) locked.add("liveUrl");
      if (v.year !== cur.year) locked.add("year");
    }

    await this.d.writer.updateBase(id, {
      slug: v.slug,
      year: v.year,
      liveUrl: v.liveUrl,
      sourceUrl: v.repoPrivate ? null : v.sourceUrl,
      repoPrivate: v.repoPrivate,
      status: v.status,
      sourceRepo: v.sourceRepo,
      deployProvider: v.deployProvider,
      ...(v.coverId !== undefined ? { coverId: v.coverId } : {}),
      visible: v.visible,
      lockedFields: [...locked],
    });
    await this.d.writer.upsertText(id, v.locale, {
      title: v.title,
      summary: v.summary,
      bodyMd: v.bodyMd,
      note: v.note,
      visible: true,
    });
    if (v.featuredRank !== cur.featuredRank)
      await this.d.writer.setFeaturedRank(id, v.featuredRank);
    await afterWrite(this.d, owner, "project.update", "project", id, [
      Tags.projects,
      Tags.project(cur.slug),
      Tags.project(v.slug),
    ]);
  }

  async setFeatured(owner: Owner, id: string, rank: number | null): Promise<void> {
    if (rank !== null && (!Number.isInteger(rank) || rank < 1 || rank > 5))
      throw new DomainError("VALIDATION", "Rank is 1 to 5");
    await this.d.writer.setFeaturedRank(id, rank);
    await afterWrite(this.d, owner, "project.feature", "project", id, [Tags.projects], { rank });
  }

  /** Sets or clears the card image. The media row is uploaded first. */
  async setCover(owner: Owner, id: string, mediaId: string | null): Promise<void> {
    const cur = await this.d.reader.findById(id, { locale: "en", includeHidden: true });
    if (!cur) throw notFound("Project");
    await this.d.writer.updateBase(id, { coverId: mediaId });
    await afterWrite(
      this.d,
      owner,
      "project.cover",
      "project",
      id,
      [Tags.projects, Tags.project(cur.slug)],
      { mediaId },
    );
  }

  async unlockField(owner: Owner, id: string, field: string): Promise<void> {
    const cur = await this.d.reader.findById(id, { locale: "en", includeHidden: true });
    if (!cur) throw notFound("Project");
    await this.d.writer.updateBase(id, {
      lockedFields: cur.lockedFields.filter((f) => f !== field),
    });
    await afterWrite(this.d, owner, "project.unlock", "project", id, [], { field });
  }

  async remove(owner: Owner, id: string): Promise<void> {
    const cur = await this.d.reader.findById(id, { locale: "en", includeHidden: true });
    if (!cur) throw notFound("Project");
    await this.d.writer.remove(id);
    await afterWrite(this.d, owner, "project.delete", "project", id, [
      Tags.projects,
      Tags.project(cur.slug),
    ]);
  }
}
