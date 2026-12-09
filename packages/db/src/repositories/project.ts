import type {
  Locale,
  Localized,
  NewProject,
  Project,
  ProjectBase,
  ProjectReader,
  ProjectText,
  ProjectWriter,
  ReadOpts,
} from "@portfolio/portfolio-sdk";
import { localize, pickForAdmin, pickTranslation } from "@portfolio/portfolio-sdk";
import { and, asc, eq, isNotNull, max, ne, sql } from "drizzle-orm";
import { ulid } from "ulid";
import type { Db } from "../client";
import * as s from "../schema";
import { textOf, translationsFor } from "./_util";

type Row = typeof s.project.$inferSelect;
type Tr = typeof s.projectI18n.$inferSelect;

export function toProjectBase(r: Row): ProjectBase {
  const {
    languagesJson,
    topicsJson,
    lockedFieldsJson,
    createdAt: _c,
    updatedAt: _u,
    deployProjectId: _dp,
    deployState: _ds,
    lastDeployedAt: _ld,
    ...rest
  } = r;
  return { ...rest, languages: languagesJson, topics: topicsJson, lockedFields: lockedFieldsJson };
}

/** Maps a ProjectBase patch to column names. */
function toColumns(p: Partial<Omit<ProjectBase, "id">>): Partial<typeof s.project.$inferInsert> {
  const { languages, topics, lockedFields, ...rest } = p;
  return {
    ...rest,
    ...(languages !== undefined ? { languagesJson: languages } : {}),
    ...(topics !== undefined ? { topicsJson: topics } : {}),
    ...(lockedFields !== undefined ? { lockedFieldsJson: lockedFields } : {}),
  };
}

const textCols = (t: ProjectText) => ({
  title: t.title,
  summary: t.summary,
  bodyMd: t.bodyMd,
  note: t.note,
  visible: t.visible,
});

export class DrizzleProjectRepo implements ProjectReader, ProjectWriter {
  constructor(private db: Db) {}

  private async localizeAll(rows: Row[], o: ReadOpts): Promise<Localized<Project>[]> {
    const tr = await translationsFor<Tr>(
      this.db,
      s.projectI18n,
      rows.map((r) => r.id),
    );
    return rows.flatMap((r) => {
      const list = tr.get(r.id) ?? [];
      const chosen = o.includeHidden
        ? pickForAdmin(list, o.locale)
        : pickTranslation(list, o.locale);
      return chosen
        ? [
            localize(
              toProjectBase(r),
              { row: textOf(chosen.row), fallback: chosen.fallback },
              o.locale,
            ),
          ]
        : [];
    });
  }

  async list(o: ReadOpts) {
    const rows = await this.db
      .select()
      .from(s.project)
      .where(o.includeHidden ? undefined : eq(s.project.visible, true))
      .orderBy(asc(s.project.sort));
    return this.localizeAll(rows, o);
  }

  async featured(locale: Locale) {
    const rows = await this.db
      .select()
      .from(s.project)
      .where(and(eq(s.project.visible, true), isNotNull(s.project.featuredRank)))
      .orderBy(asc(s.project.featuredRank));
    return this.localizeAll(rows, { locale });
  }

  private async findOne(where: ReturnType<typeof eq>, o: ReadOpts) {
    const rows = await this.db
      .select()
      .from(s.project)
      .where(o.includeHidden ? where : and(where, eq(s.project.visible, true)))
      .limit(1);
    return (await this.localizeAll(rows, o))[0] ?? null;
  }

  findBySlug(slug: string, o: ReadOpts) {
    return this.findOne(eq(s.project.slug, slug), o);
  }

  findById(id: string, o: ReadOpts) {
    return this.findOne(eq(s.project.id, id), o);
  }

  async findBySourceRepo(fullName: string) {
    const [r] = await this.db
      .select()
      .from(s.project)
      .where(sql`lower(${s.project.sourceRepo}) = ${fullName.toLowerCase()}`)
      .limit(1);
    return r ? toProjectBase(r) : null;
  }

  async slugExists(slug: string, exceptId?: string) {
    const [r] = await this.db
      .select({ id: s.project.id })
      .from(s.project)
      .where(
        exceptId
          ? and(eq(s.project.slug, slug), ne(s.project.id, exceptId))
          : eq(s.project.slug, slug),
      )
      .limit(1);
    return !!r;
  }

  async create(base: NewProject, locale: Locale, t: ProjectText) {
    const id = ulid();
    await this.db.transaction(async (tx) => {
      let sort = base.sort;
      if (sort === undefined) {
        const [m] = await tx.select({ v: max(s.project.sort) }).from(s.project);
        sort = (m?.v ?? -1) + 1;
      }
      await tx.insert(s.project).values({
        ...(toColumns({ ...base, sort }) as typeof s.project.$inferInsert),
        id,
        slug: base.slug,
      });
      await tx.insert(s.projectI18n).values({ id, locale, ...textCols(t) });
    });
    return id;
  }

  async updateBase(id: string, patch: Partial<Omit<ProjectBase, "id">>) {
    const cols = toColumns(patch);
    if (Object.keys(cols).length)
      await this.db.update(s.project).set(cols).where(eq(s.project.id, id));
  }

  async upsertText(id: string, locale: Locale, t: ProjectText) {
    await this.db
      .insert(s.projectI18n)
      .values({ id, locale, ...textCols(t) })
      .onConflictDoUpdate({
        target: [s.projectI18n.id, s.projectI18n.locale],
        set: { ...textCols(t), updatedAt: new Date() },
      });
  }

  async setFeaturedRank(id: string, rank: number | null) {
    await this.db.transaction(async (tx) => {
      if (rank !== null)
        await tx
          .update(s.project)
          .set({ featuredRank: null })
          .where(eq(s.project.featuredRank, rank));
      await tx.update(s.project).set({ featuredRank: rank }).where(eq(s.project.id, id));
    });
  }

  async remove(id: string) {
    await this.db.delete(s.project).where(eq(s.project.id, id));
  }
}
