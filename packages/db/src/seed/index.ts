import type { Db } from "../client";
import * as s from "../schema";
import * as data from "./data";
import * as bn from "./data-bn";

export interface SeedReport {
  inserted: number;
}

/**
 * Idempotent: every row has a stable id and is inserted with ON CONFLICT DO
 * NOTHING, so re-running adds only what is missing and never overwrites edits.
 */
export async function seed(db: Db): Promise<SeedReport> {
  let inserted = 0;
  const count = (r: { rowsAffected: number }) => {
    inserted += r.rowsAffected;
  };

  await db.transaction(async (tx) => {
    const p = data.profile;
    count(
      await tx
        .insert(s.profile)
        .values({ id: p.id, openToWork: p.openToWork })
        .onConflictDoNothing(),
    );
    count(
      await tx
        .insert(s.profileI18n)
        .values({
          id: p.id,
          locale: "en",
          name: p.en.name,
          headline: p.en.headline,
          stackLine: p.en.stackLine,
          tagline: p.en.tagline,
          bioMd: p.en.bioMd,
          location: p.en.location,
          knownForJson: [...p.en.knownFor],
        })
        .onConflictDoNothing(),
    );

    count(
      await tx
        .insert(s.profileI18n)
        .values({
          id: p.id,
          locale: "bn",
          ...bn.profileBn,
          knownForJson: [...bn.profileBn.knownFor],
        })
        .onConflictDoNothing(),
    );

    count(
      await tx
        .insert(s.socialLink)
        .values(data.socialLinks.map((l, i) => ({ ...l, sort: i })))
        .onConflictDoNothing(),
    );

    for (const [i, e] of data.experience.entries()) {
      count(
        await tx
          .insert(s.experience)
          .values({ id: e.id, kind: e.kind, start: e.start, end: e.end, sort: i })
          .onConflictDoNothing(),
      );
      count(
        await tx
          .insert(s.experienceI18n)
          .values({
            id: e.id,
            locale: "en",
            company: e.en.company ?? null,
            role: e.en.role ?? null,
            location: e.en.location ?? "",
            bulletsJson: e.en.bullets ?? [],
            note: e.en.note ?? "",
          })
          .onConflictDoNothing(),
      );
      const b = bn.experienceBn[e.id];
      if (b)
        count(
          await tx
            .insert(s.experienceI18n)
            .values({
              id: e.id,
              locale: "bn",
              company: b.company ?? null,
              role: b.role ?? null,
              location: b.location ?? "",
              bulletsJson: b.bullets ?? [],
              note: b.note ?? "",
            })
            .onConflictDoNothing(),
        );
    }

    for (const [i, e] of data.education.entries()) {
      count(
        await tx
          .insert(s.education)
          .values({
            id: e.id,
            kind: e.kind,
            start: e.start,
            end: e.end,
            cgpa: e.cgpa,
            showCgpa: e.showCgpa,
            sort: i,
          })
          .onConflictDoNothing(),
      );
      count(
        await tx
          .insert(s.educationI18n)
          .values({ id: e.id, locale: "en", ...e.en })
          .onConflictDoNothing(),
      );
      const b = bn.educationBn[e.id];
      if (b)
        count(
          await tx
            .insert(s.educationI18n)
            .values({ id: e.id, locale: "bn", ...b })
            .onConflictDoNothing(),
        );
    }

    for (const [gi, [key, name, skills]] of data.skillGroups.entries()) {
      const groupId = `sg_${key}`;
      count(
        await tx.insert(s.skillGroup).values({ id: groupId, key, sort: gi }).onConflictDoNothing(),
      );
      count(
        await tx
          .insert(s.skillGroupI18n)
          .values({ id: groupId, locale: "en", name })
          .onConflictDoNothing(),
      );
      const bnName = bn.skillGroupNamesBn[key];
      if (bnName)
        count(
          await tx
            .insert(s.skillGroupI18n)
            .values({ id: groupId, locale: "bn", name: bnName })
            .onConflictDoNothing(),
        );
      count(
        await tx
          .insert(s.skill)
          .values(
            skills.map((n, si) => ({ id: `sk_${key}_${slugify(n)}`, groupId, name: n, sort: si })),
          )
          .onConflictDoNothing(),
      );
    }

    for (const [i, pr] of data.projects.entries()) {
      const id = `prj_${pr.slug}`;
      count(
        await tx
          .insert(s.project)
          .values({
            id,
            slug: pr.slug,
            liveUrl: pr.liveUrl ?? null,
            sourceUrl:
              pr.sourceRepo && !pr.repoPrivate ? `https://github.com/${pr.sourceRepo}` : null,
            sourceRepo: pr.sourceRepo ?? null,
            repoPrivate: pr.repoPrivate ?? false,
            origin: pr.sourceRepo ? "github" : "manual",
            featuredRank: pr.featuredRank ?? null,
            deployProvider: pr.deployProvider ?? "none",
            deployUrl:
              pr.deployProvider && pr.deployProvider !== "none" ? (pr.liveUrl ?? null) : null,
            homepageUrl: pr.liveUrl ?? null,
            topicsJson: data.projectStacks[pr.slug] ?? [],
            visible: pr.visible ?? true,
            sort: i,
          })
          .onConflictDoNothing(),
      );
      count(
        await tx
          .insert(s.projectI18n)
          .values({ id, locale: "en", title: pr.title, summary: pr.summary, note: pr.note ?? "" })
          .onConflictDoNothing(),
      );
      const b = bn.projectsBn[pr.slug];
      if (b)
        count(
          await tx
            .insert(s.projectI18n)
            .values({ id, locale: "bn", title: b.title, summary: b.summary, note: b.note ?? "" })
            .onConflictDoNothing(),
        );
    }

    count(
      await tx
        .insert(s.section)
        .values(data.sections.map(([key, visible], i) => ({ key, page: "/", visible, sort: i })))
        .onConflictDoNothing(),
    );
    count(
      await tx
        .insert(s.featureFlag)
        .values(data.flags.map(([key, state]) => ({ key, state })))
        .onConflictDoNothing(),
    );
    count(
      await tx
        .insert(s.setting)
        .values(Object.entries(data.settings).map(([key, value]) => ({ key, value })))
        .onConflictDoNothing(),
    );
  });

  return { inserted };
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
