import { describe, expect, it } from "vitest";
import { createPortfolioClient } from "../client";
import { DomainError } from "../domain/errors";
import { FIXTURE_NOW, memoryDeps } from "../testing";

const sdk = () => createPortfolioClient(memoryDeps({ now: FIXTURE_NOW }).deps);

describe("GrowthService", () => {
  it("lists only published courses", async () => {
    expect((await sdk().public.growth.courses()).map((c) => c.slug)).toEqual(["next-basics"]);
  });

  it("serves a course with its visible lessons, and 404s a draft", async () => {
    const s = sdk();
    const { course, lessons } = await s.public.growth.course("next-basics");
    expect(course.title).toBe("Next.js basics");
    expect(lessons.map((l) => l.slug)).toEqual(["setup", "routing"]);
    await expect(s.public.growth.course("draft-course")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("finds a lesson with its neighbours, never a hidden one", async () => {
    const s = sdk();
    const first = await s.public.growth.lesson("next-basics", "setup");
    expect(first.prev).toBeNull();
    expect(first.next?.slug).toBe("routing");
    const last = await s.public.growth.lesson("next-basics", "routing");
    expect(last.prev?.slug).toBe("setup");
    expect(last.next).toBeNull();
    await expect(s.public.growth.lesson("next-basics", "hidden")).rejects.toBeInstanceOf(
      DomainError,
    );
    await expect(s.public.growth.lesson("draft-course", "x")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("splits videos by language and resolves ids", async () => {
    const s = sdk();
    expect((await s.public.growth.videos("bn")).map((v) => v.id)).toEqual(["vid_bn1"]);
    expect(await s.public.growth.videosByIds([])).toEqual([]);
    expect((await s.public.growth.videosByIds(["vid_en1"]))[0]?.title).toMatch(/Server actions/);
  });
});
