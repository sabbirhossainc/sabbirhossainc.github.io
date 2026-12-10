import type {
  Award,
  CommunityRole,
  Course,
  GrowthReader,
  Lesson,
  Locale,
  PressMention,
  Talk,
  Video,
} from "@portfolio/portfolio-sdk";
import { and, asc, desc, eq, inArray, isNull, type SQL, sql } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import type { Db } from "../client";
import * as s from "../schema";

type Vis = { includeHidden?: boolean };
const visibleOnly = (col: SQLiteColumn, o: Vis): SQL | undefined =>
  o.includeHidden ? undefined : eq(col, true);
const strip = <T extends { createdAt: Date; updatedAt: Date }>({
  createdAt: _c,
  updatedAt: _u,
  ...rest
}: T) => rest;

/** Read-only adapter for the growth pages; one query per list, no joins needed. */
export class DrizzleGrowthRepo implements GrowthReader {
  constructor(private db: Db) {}

  async videos(o: { locale?: Locale } & Vis): Promise<Video[]> {
    const rows = await this.db
      .select()
      .from(s.video)
      .where(
        and(visibleOnly(s.video.visible, o), o.locale ? eq(s.video.locale, o.locale) : undefined),
      )
      .orderBy(sql`coalesce(${s.video.publishedAt}, 0) desc`, asc(s.video.sort));
    return rows.map(strip);
  }

  async findVideos(ids: string[]): Promise<Video[]> {
    if (!ids.length) return [];
    return (await this.db.select().from(s.video).where(inArray(s.video.id, ids))).map(strip);
  }

  async talks(o: Vis): Promise<Talk[]> {
    const rows = await this.db
      .select()
      .from(s.talk)
      .where(visibleOnly(s.talk.visible, o))
      .orderBy(desc(s.talk.date), asc(s.talk.sort));
    return rows.map(strip);
  }

  async courses(o: Vis): Promise<Course[]> {
    const rows = await this.db
      .select()
      .from(s.course)
      .where(visibleOnly(s.course.visible, o))
      .orderBy(asc(s.course.sort));
    return rows.map(strip);
  }

  async courseBySlug(slug: string, o: Vis): Promise<Course | null> {
    const [r] = await this.db
      .select()
      .from(s.course)
      .where(and(eq(s.course.slug, slug), visibleOnly(s.course.visible, o)));
    return r ? strip(r) : null;
  }

  async lessons(courseId: string, o: Vis): Promise<Lesson[]> {
    const rows = await this.db
      .select()
      .from(s.lesson)
      .where(and(eq(s.lesson.courseId, courseId), visibleOnly(s.lesson.visible, o)))
      .orderBy(asc(s.lesson.sort));
    return rows.map(strip);
  }

  async awards(o: Vis): Promise<Award[]> {
    const rows = await this.db
      .select()
      .from(s.award)
      .where(visibleOnly(s.award.visible, o))
      .orderBy(desc(s.award.date), asc(s.award.sort));
    return rows.map(strip);
  }

  async press(o: Vis): Promise<PressMention[]> {
    const rows = await this.db
      .select()
      .from(s.pressMention)
      .where(visibleOnly(s.pressMention.visible, o))
      .orderBy(desc(s.pressMention.date), asc(s.pressMention.sort));
    return rows.map(strip);
  }

  async community(o: Vis): Promise<CommunityRole[]> {
    const c = s.communityRole;
    const rows = await this.db
      .select()
      .from(c)
      .where(visibleOnly(c.visible, o))
      .orderBy(sql`${isNull(c.end)} desc`, desc(c.start), asc(c.sort));
    return rows.map(strip);
  }
}
