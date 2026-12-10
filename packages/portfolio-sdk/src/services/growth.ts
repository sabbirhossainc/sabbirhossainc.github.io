import { notFound } from "../domain/errors";
import type { Course, Lesson, Video } from "../domain/growth";
import type { Locale } from "../domain/locale";
import type { GrowthReader } from "../ports/repositories";

export interface CourseWithLessons {
  course: Course;
  lessons: Lesson[];
}

/**
 * Read side of the growth pages. Writes arrive with the admin (Phase 7).
 * A course is public only when it is visible and published; its lessons
 * only through a public course.
 */
export class GrowthService {
  constructor(private d: { growth: GrowthReader }) {}

  videos(locale?: Locale): Promise<Video[]> {
    return this.d.growth.videos(locale ? { locale } : {});
  }

  videosByIds(ids: string[]): Promise<Video[]> {
    return ids.length ? this.d.growth.findVideos(ids) : Promise.resolve([]);
  }

  talks() {
    return this.d.growth.talks({});
  }

  async courses(): Promise<Course[]> {
    return (await this.d.growth.courses({})).filter((c) => c.status === "published");
  }

  async course(slug: string): Promise<CourseWithLessons> {
    const course = await this.d.growth.courseBySlug(slug, {});
    if (!course || course.status !== "published") throw notFound("Course");
    return { course, lessons: await this.d.growth.lessons(course.id, {}) };
  }

  async lesson(courseSlug: string, lessonSlug: string) {
    const { course, lessons } = await this.course(courseSlug);
    const i = lessons.findIndex((l) => l.slug === lessonSlug);
    if (i < 0) throw notFound("Lesson");
    return {
      course,
      lesson: lessons[i]!,
      prev: lessons[i - 1] ?? null,
      next: lessons[i + 1] ?? null,
      lessons,
    };
  }

  awards() {
    return this.d.growth.awards({});
  }

  press() {
    return this.d.growth.press({});
  }

  community() {
    return this.d.growth.community({});
  }
}
