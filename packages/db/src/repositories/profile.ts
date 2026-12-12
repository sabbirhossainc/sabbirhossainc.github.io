import type {
  Education,
  Experience,
  ExperienceInput,
  Locale,
  Localized,
  Profile,
  ProfileInput,
  ProfileReader,
  ProfileWriter,
  ReadOpts,
  SkillGroup,
  SocialLink,
} from "@portfolio/portfolio-sdk";
import { localize, pickForAdmin, pickTranslation } from "@portfolio/portfolio-sdk";
import { asc, eq, inArray, max } from "drizzle-orm";
import { ulid } from "ulid";
import type { Db } from "../client";
import * as s from "../schema";
import { textOf, translationsFor } from "./_util";

const pick = <R extends { locale: Locale; visible: boolean }>(
  rows: R[] | undefined,
  o: ReadOpts,
) =>
  rows ? (o.includeHidden ? pickForAdmin(rows, o.locale) : pickTranslation(rows, o.locale)) : null;

export class DrizzleProfileRepo implements ProfileReader, ProfileWriter {
  constructor(private db: Db) {}

  async get(o: ReadOpts): Promise<Localized<Profile> | null> {
    const [p] = await this.db.select().from(s.profile).limit(1);
    if (!p) return null;
    const tr = (
      await translationsFor<typeof s.profileI18n.$inferSelect>(this.db, s.profileI18n, [p.id])
    ).get(p.id);
    const chosen = pick(tr, o);
    if (!chosen) return null;
    const { knownForJson, ...text } = textOf(chosen.row);
    return localize(
      {
        id: p.id,
        openToWork: p.openToWork,
        avatarId: p.avatarId,
        resumeId: p.resumeId,
        knownFor: knownForJson,
      },
      { row: text, fallback: chosen.fallback },
      o.locale,
    );
  }

  async socialLinks(o: { includeHidden?: boolean }): Promise<SocialLink[]> {
    const rows = await this.db
      .select()
      .from(s.socialLink)
      .where(o.includeHidden ? undefined : eq(s.socialLink.visible, true))
      .orderBy(asc(s.socialLink.sort));
    return rows.map(({ createdAt: _c, updatedAt: _u, ...l }) => l);
  }

  async experience(o: ReadOpts): Promise<Localized<Experience>[]> {
    const rows = await this.db
      .select()
      .from(s.experience)
      .where(o.includeHidden ? undefined : eq(s.experience.visible, true))
      .orderBy(asc(s.experience.sort));
    const tr = await translationsFor<typeof s.experienceI18n.$inferSelect>(
      this.db,
      s.experienceI18n,
      rows.map((r) => r.id),
    );
    return rows.flatMap(({ createdAt: _c, updatedAt: _u, ...base }) => {
      const chosen = pick(tr.get(base.id), o);
      if (!chosen) return [];
      const { bulletsJson, ...text } = textOf(chosen.row);
      return [
        localize(
          base,
          { row: { ...text, bullets: bulletsJson }, fallback: chosen.fallback },
          o.locale,
        ),
      ];
    });
  }

  async education(o: ReadOpts): Promise<Localized<Education>[]> {
    const rows = await this.db
      .select()
      .from(s.education)
      .where(o.includeHidden ? undefined : eq(s.education.visible, true))
      .orderBy(asc(s.education.sort));
    const tr = await translationsFor<typeof s.educationI18n.$inferSelect>(
      this.db,
      s.educationI18n,
      rows.map((r) => r.id),
    );
    return rows.flatMap(({ createdAt: _c, updatedAt: _u, ...base }) => {
      const chosen = pick(tr.get(base.id), o);
      return chosen
        ? [localize(base, { row: textOf(chosen.row), fallback: chosen.fallback }, o.locale)]
        : [];
    });
  }

  async skills(o: ReadOpts): Promise<Localized<SkillGroup>[]> {
    const groups = await this.db
      .select()
      .from(s.skillGroup)
      .where(o.includeHidden ? undefined : eq(s.skillGroup.visible, true))
      .orderBy(asc(s.skillGroup.sort));
    const ids = groups.map((g) => g.id);
    if (!ids.length) return [];
    const [tr, chips] = await Promise.all([
      translationsFor<typeof s.skillGroupI18n.$inferSelect>(this.db, s.skillGroupI18n, ids),
      this.db
        .select()
        .from(s.skill)
        .where(inArray(s.skill.groupId, ids))
        .orderBy(asc(s.skill.sort)),
    ]);
    return groups.flatMap(({ createdAt: _c, updatedAt: _u, ...g }) => {
      const chosen = pick(tr.get(g.id), o);
      if (!chosen) return [];
      const skills = chips
        .filter((k) => k.groupId === g.id && (o.includeHidden || k.visible))
        .map((k) => ({ id: k.id, name: k.name, visible: k.visible, sort: k.sort }));
      return [
        localize(
          { ...g, skills },
          { row: textOf(chosen.row), fallback: chosen.fallback },
          o.locale,
        ),
      ];
    });
  }

  async saveProfile(i: ProfileInput): Promise<void> {
    const [p] = await this.db.select({ id: s.profile.id }).from(s.profile).limit(1);
    if (!p) throw new Error("Profile row missing: run the seed");
    const text = {
      name: i.name,
      headline: i.headline,
      stackLine: i.stackLine,
      tagline: i.tagline,
      bioMd: i.bioMd,
      location: i.location,
      knownForJson: i.knownFor,
    };
    await this.db.transaction(async (tx) => {
      await tx.update(s.profile).set({ openToWork: i.openToWork }).where(eq(s.profile.id, p.id));
      await tx
        .insert(s.profileI18n)
        .values({ id: p.id, locale: i.locale, ...text })
        .onConflictDoUpdate({
          target: [s.profileI18n.id, s.profileI18n.locale],
          set: { ...text, updatedAt: new Date() },
        });
    });
  }

  async setAvatar(mediaId: string | null): Promise<void> {
    const [p] = await this.db.select({ id: s.profile.id }).from(s.profile).limit(1);
    if (!p) throw new Error("Profile row missing: run the seed");
    await this.db.update(s.profile).set({ avatarId: mediaId }).where(eq(s.profile.id, p.id));
  }

  private expText(i: ExperienceInput) {
    return {
      company: i.company,
      role: i.role,
      location: i.location,
      summaryMd: i.summaryMd,
      bulletsJson: i.bullets,
      note: i.note,
    };
  }

  async createExperience(i: ExperienceInput): Promise<string> {
    const id = ulid();
    await this.db.transaction(async (tx) => {
      const [m] = await tx.select({ v: max(s.experience.sort) }).from(s.experience);
      await tx.insert(s.experience).values({
        id,
        kind: i.kind,
        start: i.start,
        end: i.end,
        url: i.url,
        visible: i.visible,
        sort: (m?.v ?? -1) + 1,
      });
      await tx.insert(s.experienceI18n).values({ id, locale: i.locale, ...this.expText(i) });
    });
    return id;
  }

  async updateExperience(id: string, i: ExperienceInput): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .update(s.experience)
        .set({ kind: i.kind, start: i.start, end: i.end, url: i.url, visible: i.visible })
        .where(eq(s.experience.id, id));
      await tx
        .insert(s.experienceI18n)
        .values({ id, locale: i.locale, ...this.expText(i) })
        .onConflictDoUpdate({
          target: [s.experienceI18n.id, s.experienceI18n.locale],
          set: { ...this.expText(i), updatedAt: new Date() },
        });
    });
  }

  async removeExperience(id: string): Promise<void> {
    await this.db.delete(s.experience).where(eq(s.experience.id, id));
  }
}
