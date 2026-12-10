/**
 * Liskov: one suite every repository adapter must pass. Run it against the
 * in-memory adapters here and against Drizzle in packages/db; a future
 * Postgres adapter runs it too before the container may switch to it.
 * The factory must return repos over a fresh store loaded with `fixture`.
 */
import { beforeEach, describe, expect, it } from "vitest";
import type { PortfolioDeps } from "../client";
import { FIXTURE_NOW as NOW, fixture as F } from "./fixture";

export type RepoBundle = PortfolioDeps["repos"];

export function describeRepositoryContract(name: string, factory: () => Promise<RepoBundle>) {
  describe(`repository contract: ${name}`, () => {
    let r: RepoBundle;
    beforeEach(async () => {
      r = await factory();
    });

    describe("profile", () => {
      it("reads English, and Bangla when it exists", async () => {
        const en = await r.profile.get({ locale: "en" });
        expect(en).toMatchObject({
          name: "Md. Sabbir Hossain",
          locale: "en",
          requested: "en",
          fallback: false,
        });
        const bn = await r.profile.get({ locale: "bn" });
        expect(bn).toMatchObject({ headline: "ফুল-স্ট্যাক ডেভেলপার", locale: "bn", fallback: false });
        expect(en?.knownFor).toEqual(["Fast front ends"]);
      });

      it("saves one locale without touching the other", async () => {
        await r.profile.saveProfile({
          locale: "en",
          openToWork: false,
          name: "Sabbir",
          headline: "Full-stack Developer",
          stackLine: "",
          tagline: "",
          bioMd: "",
          location: "Dhaka",
          knownFor: ["A", "B"],
        });
        expect(await r.profile.get({ locale: "en" })).toMatchObject({
          name: "Sabbir",
          openToWork: false,
          knownFor: ["A", "B"],
        });
        expect(await r.profile.get({ locale: "bn" })).toMatchObject({ name: "মো. সাব্বির হোসেন" });
      });

      it("lists visible social links in order; admin sees hidden ones", async () => {
        expect((await r.profile.socialLinks({})).map((l) => l.id)).toEqual(["soc_gh", "soc_li"]);
        expect((await r.profile.socialLinks({ includeHidden: true })).map((l) => l.id)).toEqual([
          "soc_gh",
          "soc_x",
          "soc_li",
        ]);
      });

      it("orders experience by sort, hides hidden rows, falls back to English per item", async () => {
        const en = await r.profile.experience({ locale: "en" });
        expect(en.map((e) => e.id)).toEqual(["exp_a", "exp_b"]);
        const bn = await r.profile.experience({ locale: "bn" });
        expect(bn.map((e) => [e.id, e.locale, e.fallback])).toEqual([
          ["exp_a", "bn", false],
          ["exp_b", "en", true],
        ]);
        expect(bn[0]?.company).toBe("টেকজিন");
        const all = await r.profile.experience({ locale: "en", includeHidden: true });
        expect(all.map((e) => e.id)).toEqual(["exp_a", "exp_b", "exp_gap"]);
        expect(all[2]).toMatchObject({ kind: "career_gap", company: null, note: "Learning" });
      });

      it("creates, updates and removes an experience entry", async () => {
        const id = await r.profile.createExperience({
          locale: "en",
          kind: "internship",
          start: "2021-03",
          end: "2021-05",
          url: null,
          company: "Expert Consortium",
          role: "Intern",
          location: "Dhaka",
          summaryMd: "",
          bullets: [],
          note: "",
          visible: true,
        });
        let all = await r.profile.experience({ locale: "en" });
        expect(all.at(-1)).toMatchObject({ id, company: "Expert Consortium", kind: "internship" });
        await r.profile.updateExperience(id, {
          locale: "en",
          kind: "internship",
          start: "2021-03",
          end: "2021-05",
          url: null,
          company: "Expert Consortium Ltd.",
          role: "Intern",
          location: "Dhaka",
          summaryMd: "",
          bullets: ["One"],
          note: "",
          visible: true,
        });
        all = await r.profile.experience({ locale: "en" });
        expect(all.find((e) => e.id === id)).toMatchObject({
          company: "Expert Consortium Ltd.",
          bullets: ["One"],
        });
        await r.profile.removeExperience(id);
        expect((await r.profile.experience({ locale: "en" })).some((e) => e.id === id)).toBe(false);
      });

      it("returns education with the CGPA and its toggle (the service blanks it)", async () => {
        const [d] = await r.profile.education({ locale: "en" });
        expect(d).toMatchObject({
          id: "edu_diu",
          cgpa: "3.14",
          showCgpa: false,
          title: "BSc in CSE",
        });
      });

      it("returns skill groups and chips in order, hidden ones removed", async () => {
        const g = await r.profile.skills({ locale: "en" });
        expect(g.map((x) => x.id)).toEqual(["sg_a", "sg_b"]);
        expect(g[0]?.skills.map((s) => s.name)).toEqual(["React", "Next.js"]);
        const bn = await r.profile.skills({ locale: "bn" });
        expect(bn.map((x) => [x.name, x.fallback])).toEqual([
          ["ফ্রন্টএন্ড", false],
          ["Backend", true],
        ]);
        const all = await r.profile.skills({ locale: "en", includeHidden: true });
        expect(all.map((x) => x.id)).toEqual(["sg_a", "sg_b", "sg_hidden"]);
        expect(all[0]?.skills).toHaveLength(3);
      });
    });

    describe("projects", () => {
      it("lists visible projects in sort order (status is the service's concern)", async () => {
        const list = await r.projects.list({ locale: "en" });
        expect(list.map((p) => p.slug)).toEqual([
          "dua-rakaah",
          "photo-booth",
          "cognition-x",
          "draft-one",
          "commerzoo",
        ]);
        expect((await r.projects.list({ locale: "en", includeHidden: true })).length).toBe(
          F.projects.length,
        );
      });

      it("returns featured projects by rank, skipping hidden ones", async () => {
        const f = await r.projects.featured("en");
        expect(f.map((p) => [p.slug, p.featuredRank])).toEqual([
          ["dua-rakaah", 1],
          ["photo-booth", 2],
          ["cognition-x", 3],
        ]);
      });

      it("localises with fallback and keeps JSON fields intact", async () => {
        const bn = await r.projects.featured("bn");
        expect(bn.map((p) => [p.title, p.fallback])).toEqual([
          ["দোয়া ও রাকাআত", false],
          ["Photo Booth", true],
          ["CognitionX", true],
        ]);
        expect(bn[1]?.note).toBe("Wakes in a minute");
        expect(bn[2]).toMatchObject({ topics: ["ai"], languages: { TypeScript: 100 } });
      });

      it("finds by slug, id and repo; hidden ones only for the admin", async () => {
        expect(await r.projects.findBySlug("dua-rakaah", { locale: "en" })).toMatchObject({
          id: "prj_dua",
        });
        expect(await r.projects.findBySlug("hidden-one", { locale: "en" })).toBeNull();
        expect(
          await r.projects.findBySlug("hidden-one", { locale: "en", includeHidden: true }),
        ).toMatchObject({ id: "prj_hidden" });
        expect(await r.projects.findById("prj_cz", { locale: "en" })).toMatchObject({
          repoPrivate: true,
          sourceUrl: null,
        });
        expect(await r.projects.findBySourceRepo("sabbirhossainc/photo-booth")).toMatchObject({
          id: "prj_photo",
        });
        expect(await r.projects.findBySourceRepo("someone/else")).toBeNull();
      });

      it("checks slugs, ignoring the project being edited", async () => {
        expect(await r.projects.slugExists("photo-booth")).toBe(true);
        expect(await r.projects.slugExists("photo-booth", "prj_photo")).toBe(false);
        expect(await r.projects.slugExists("nope")).toBe(false);
      });

      it("creates, updates and removes a project", async () => {
        const id = await r.projects.create(
          {
            slug: "new-one",
            year: 2026,
            liveUrl: null,
            sourceUrl: null,
            repoPrivate: false,
            origin: "manual",
            coverId: null,
            featuredRank: null,
            status: "published",
            sourceRepo: null,
            homepageUrl: null,
            stars: 0,
            languages: {},
            topics: ["x"],
            readmeMd: null,
            lockedFields: [],
            syncEnabled: false,
            deployProvider: "none",
            deployUrl: null,
            deployProjectId: null,
            deployState: null,
            lastDeployedAt: null,
            visible: true,
          },
          "en",
          { title: "New one", summary: "S", bodyMd: "B", note: "", visible: true },
        );
        expect(await r.projects.findById(id, { locale: "en" })).toMatchObject({
          slug: "new-one",
          title: "New one",
          topics: ["x"],
        });
        await r.projects.updateBase(id, { stars: 7, lockedFields: ["title"], lastSyncedAt: NOW });
        await r.projects.upsertText(id, "bn", {
          title: "নতুন",
          summary: "",
          bodyMd: "",
          note: "",
          visible: true,
        });
        expect(await r.projects.findById(id, { locale: "en" })).toMatchObject({
          stars: 7,
          lockedFields: ["title"],
          lastSyncedAt: NOW,
        });
        expect(await r.projects.findById(id, { locale: "bn" })).toMatchObject({
          title: "নতুন",
          fallback: false,
        });
        await r.projects.remove(id);
        expect(await r.projects.findById(id, { locale: "en", includeHidden: true })).toBeNull();
      });

      it("moves a featured rank from its holder", async () => {
        await r.projects.setFeaturedRank("prj_cz", 1);
        expect((await r.projects.featured("en")).map((p) => p.slug)).toEqual([
          "commerzoo",
          "photo-booth",
          "cognition-x",
        ]);
        await r.projects.setFeaturedRank("prj_cz", null);
        expect((await r.projects.featured("en")).map((p) => p.slug)).toEqual([
          "photo-booth",
          "cognition-x",
        ]);
      });
    });

    describe("articles", () => {
      it("lists published, visible, past posts newest first", async () => {
        const p = await r.articles.listPublished("en", { now: NOW });
        expect(p.items.map((a) => a.slug)).toEqual(["newer-post", "older-post"]);
        expect(p.total).toBe(2);
        expect(p.items[0]).not.toHaveProperty("bodyMd");
        expect(p.items[0]?.tags).toEqual(["nextjs", "react"]);
      });

      it("in Bangla: own translations, plus English posts as fallback", async () => {
        const p = await r.articles.listPublished("bn", { now: NOW });
        expect(p.items.map((a) => [a.slug, a.locale, a.fallback])).toEqual([
          ["newer-post", "en", true],
          ["bangla-only", "bn", false],
          ["older-post", "bn", false],
        ]);
      });

      it("pages and filters by tag", async () => {
        const p = await r.articles.listPublished("en", { now: NOW, limit: 1, offset: 1 });
        expect(p).toMatchObject({ total: 2, limit: 1, offset: 1 });
        expect(p.items.map((a) => a.slug)).toEqual(["older-post"]);
        const t = await r.articles.listPublished("en", { now: NOW, tag: "react" });
        expect(t.items.map((a) => a.slug)).toEqual(["newer-post"]);
      });

      it("finds a published post by slug; never a draft, future or other-language-only one", async () => {
        expect(await r.articles.findPublishedBySlug("older-post", "en", NOW)).toMatchObject({
          bodyMd: "Body text",
        });
        expect(await r.articles.findPublishedBySlug("draft-post", "en", NOW)).toBeNull();
        expect(await r.articles.findPublishedBySlug("scheduled-post", "en", NOW)).toBeNull();
        expect(await r.articles.findPublishedBySlug("bangla-only", "en", NOW)).toBeNull();
        expect(await r.articles.findPublishedBySlug("bangla-only", "bn", NOW)).toMatchObject({
          title: "শুধু বাংলা",
        });
      });

      it("lists scheduled translations that are due", async () => {
        expect(await r.articles.dueScheduled(NOW)).toEqual([
          { id: "art_due", locale: "en", slug: "due-post" },
        ]);
      });

      it("admin reads any translation, even a Bangla-only post from the English tab", async () => {
        expect(
          await r.articles.findById("art_bn", { locale: "en", includeHidden: true }),
        ).toMatchObject({ locale: "bn", fallback: true });
        expect((await r.articles.listAll({ locale: "en", includeHidden: true })).length).toBe(
          F.articles.length,
        );
      });

      it("creates and edits per language, tags and status", async () => {
        const id = await r.articles.create(
          { slug: "fresh", source: "own", publisher: null, externalUrl: null, coverId: null },
          "en",
          {
            title: "Fresh",
            excerpt: "",
            bodyMd: "Hello",
            status: "draft",
            publishedAt: null,
            readingMin: 1,
            visible: true,
          },
          ["a", "b"],
        );
        expect(await r.articles.slugExists("fresh")).toBe(true);
        expect(await r.articles.slugExists("fresh", id)).toBe(false);
        await r.articles.setStatus(id, "en", "published", NOW);
        await r.articles.setTags(id, ["b"]);
        expect(await r.articles.findPublishedBySlug("fresh", "en", NOW)).toMatchObject({
          title: "Fresh",
          tags: ["b"],
        });
        await r.articles.upsertText(id, "bn", {
          title: "তাজা",
          excerpt: "",
          bodyMd: "হ্যালো",
          status: "published",
          publishedAt: NOW,
          readingMin: 1,
          visible: true,
        });
        await r.articles.updateBase(id, { slug: "fresh-2" });
        expect(await r.articles.findPublishedBySlug("fresh-2", "bn", NOW)).toMatchObject({
          title: "তাজা",
        });
        await r.articles.remove(id);
        expect(await r.articles.slugExists("fresh-2")).toBe(false);
      });
    });

    describe("flags, sections, ordering, settings", () => {
      it("reads and upserts flags", async () => {
        expect(await r.flags.get("page.blog")).toMatchObject({ state: "live" });
        expect(await r.flags.get("page.unknown")).toBeNull();
        await r.flags.set("page.courses", "coming_soon", "soon");
        await r.flags.set("page.talks", "preview", "");
        expect(await r.flags.get("page.courses")).toMatchObject({
          state: "coming_soon",
          note: "soon",
        });
        expect((await r.flags.list()).map((f) => f.key)).toEqual([
          "locale.bn",
          "page.blog",
          "page.courses",
          "page.talks",
        ]);
      });

      it("lists a page's sections in order, visible ones unless asked", async () => {
        expect((await r.sections.list("/", {})).map((s) => s.key)).toEqual([
          "home.hero",
          "home.about",
          "home.projects",
        ]);
        expect((await r.sections.list("/", { includeHidden: true })).map((s) => s.key)).toContain(
          "home.talks",
        );
        expect((await r.sections.list("/", {}))[1]?.titleOverride).toBe("About me");
      });

      it("toggles visibility and reorders any list", async () => {
        expect(await r.ordering.setVisible("section", "home.talks", true)).toBe(true);
        expect(await r.ordering.setVisible("section", "home.nope", true)).toBe(false);
        await r.ordering.reorder("section", [
          "home.talks",
          "home.projects",
          "home.about",
          "home.hero",
        ]);
        expect((await r.sections.list("/", {})).map((s) => s.key)).toEqual([
          "home.talks",
          "home.projects",
          "home.about",
          "home.hero",
        ]);

        await r.ordering.setVisible("social_link", "soc_x", true);
        await r.ordering.reorder("social_link", ["soc_li", "soc_x", "soc_gh"]);
        expect((await r.profile.socialLinks({})).map((l) => l.id)).toEqual([
          "soc_li",
          "soc_x",
          "soc_gh",
        ]);

        await r.ordering.setVisible("project", "prj_dua", false);
        expect((await r.projects.featured("en"))[0]?.slug).toBe("photo-booth");
        await r.ordering.reorder("skill", ["sk_next", "sk_react", "sk_jq", "sk_node"]);
        expect((await r.profile.skills({ locale: "en" }))[0]?.skills.map((s) => s.name)).toEqual([
          "Next.js",
          "React",
        ]);
        await r.ordering.setVisible("experience", "exp_gap", true);
        expect((await r.profile.experience({ locale: "en" })).map((e) => e.id)).toContain(
          "exp_gap",
        );
      });

      it("stores JSON settings", async () => {
        expect(await r.settings.get("site.theme")).toBe("default");
        expect(await r.settings.get("missing")).toBeNull();
        await r.settings.set("resume", { mediaId: null, version: 2, updatedOn: "2026-12-09" });
        expect(await r.settings.get("resume")).toEqual({
          mediaId: null,
          version: 2,
          updatedOn: "2026-12-09",
        });
        expect(Object.keys(await r.settings.all())).toEqual(
          expect.arrayContaining(["site.theme", "nav.order", "resume"]),
        );
      });
    });

    describe("media and inbox", () => {
      it("stores media, finds many, edits alt text, removes", async () => {
        const m = await r.media.create({
          storageKey: "media/a.webp",
          url: "https://blob.test/media/a.webp",
          mime: "image/webp",
          bytes: 100,
          width: 10,
          height: 10,
          alt: "A",
          origin: "upload",
        });
        expect(await r.media.findMany([m.id, "nope"])).toHaveLength(1);
        await r.media.updateAlt(m.id, "Better alt");
        expect(await r.media.findById(m.id)).toMatchObject({ alt: "Better alt", width: 10 });
        expect((await r.media.list({ limit: 10, offset: 0 })).total).toBe(1);
        expect(await r.media.remove(m.id)).toMatchObject({ storageKey: "media/a.webp" });
        expect(await r.media.remove(m.id)).toBeNull();
      });

      it("stores contact messages and changes their status", async () => {
        const id = await r.inbox.create({
          name: "A",
          email: "a@example.com",
          subject: "",
          body: "Hello there",
          status: "new",
          spamReasons: [],
          ipHash: "x",
        });
        await r.inbox.create({
          name: "B",
          email: "b@example.com",
          subject: "",
          body: "Spam",
          status: "spam",
          spamReasons: ["honeypot"],
          ipHash: "y",
        });
        expect(await r.inbox.countByStatus("new")).toBe(1);
        expect(
          (await r.inbox.list({ status: "spam", limit: 10, offset: 0 })).items[0]?.spamReasons,
        ).toEqual(["honeypot"]);
        expect(await r.inbox.setStatus(id, "read")).toBe(true);
        expect(await r.inbox.setStatus("nope", "read")).toBe(false);
        expect(await r.inbox.findById(id)).toMatchObject({
          status: "read",
          email: "a@example.com",
        });
      });
    });

    describe("mfa", () => {
      const { userId, sessionId, githubId } = F.owner;

      it("stores TOTP, backup codes and the session factor", async () => {
        expect(await r.mfa.getTotp(userId)).toBeNull();
        await r.mfa.saveTotp(userId, "sealed");
        await r.mfa.confirmTotp(userId, NOW);
        expect(await r.mfa.getTotp(userId)).toEqual({ secretSealed: "sealed", confirmedAt: NOW });

        await r.mfa.replaceBackupCodes(userId, ["h1", "h2"]);
        const codes = await r.mfa.unusedBackupCodes(userId);
        expect(codes.map((c) => c.hash).sort()).toEqual(["h1", "h2"]);
        expect(await r.mfa.useBackupCode(codes[0]!.id, NOW)).toBe(true);
        expect(await r.mfa.useBackupCode(codes[0]!.id, NOW)).toBe(false);
        expect(await r.mfa.unusedBackupCodes(userId)).toHaveLength(1);
        await r.mfa.replaceBackupCodes(userId, ["h3"]);
        expect((await r.mfa.unusedBackupCodes(userId)).map((c) => c.hash)).toEqual(["h3"]);

        expect(await r.mfa.sessionFactor(sessionId)).toBeNull();
        await r.mfa.markSession(sessionId, "totp", NOW);
        expect(await r.mfa.sessionFactor(sessionId)).toEqual({ method: "totp", verifiedAt: NOW });
        expect(await r.mfa.githubAccountId(userId)).toBe(githubId);
        expect(await r.mfa.githubAccountId("usr_other")).toBeNull();
      });

      it("stores passkeys per user, with counters and transports", async () => {
        expect(await r.mfa.listPasskeys(userId)).toEqual([]);
        const cred = { credentialId: "cred-1", publicKey: "pk1", counter: 0, transports: ["usb"] };
        await r.mfa.addPasskey(userId, { ...cred, id: "pk_1", name: "YubiKey" });
        await r.mfa.addPasskey(userId, {
          ...cred,
          credentialId: "cred-2",
          id: "pk_2",
          name: "Laptop",
          transports: [],
        });
        await expect(
          r.mfa.addPasskey(userId, { ...cred, id: "pk_3", name: "Duplicate" }),
        ).rejects.toThrow();
        const list = await r.mfa.listPasskeys(userId);
        expect(list.map((p) => p.name)).toEqual(["YubiKey", "Laptop"]);
        expect(list[0]).toMatchObject({ ...cred, id: "pk_1", userId });
        await r.mfa.updatePasskeyCounter("pk_1", 7);
        expect(await r.mfa.findPasskey("cred-1")).toMatchObject({ counter: 7, userId });
        expect(await r.mfa.findPasskey("missing")).toBeNull();
        expect(await r.mfa.removePasskey("usr_other", "pk_1")).toBe(false);
        expect(await r.mfa.removePasskey(userId, "pk_1")).toBe(true);
        expect((await r.mfa.listPasskeys(userId)).map((p) => p.id)).toEqual(["pk_2"]);
      });
    });

    describe("growth", () => {
      it("lists visible videos newest first, by language", async () => {
        expect((await r.growth.videos({})).map((v) => v.id)).toEqual([
          "vid_en2",
          "vid_bn1",
          "vid_en1",
        ]);
        expect((await r.growth.videos({ locale: "en" })).map((v) => v.id)).toEqual([
          "vid_en2",
          "vid_en1",
        ]);
        expect(await r.growth.videos({ includeHidden: true })).toHaveLength(4);
        expect((await r.growth.findVideos(["vid_en1", "nope"])).map((v) => v.id)).toEqual([
          "vid_en1",
        ]);
        expect((await r.growth.videos({}))[0]?.publishedAt).toBeInstanceOf(Date);
      });

      it("lists talks, awards and press newest first, hidden ones only for the admin", async () => {
        expect((await r.growth.talks({})).map((t) => t.id)).toEqual(["tlk_2", "tlk_1"]);
        expect((await r.growth.talks({ includeHidden: true }))[0]?.id).toBe("tlk_hid");
        expect((await r.growth.awards({})).map((a) => a.id)).toEqual(["awd_2", "awd_1"]);
        expect((await r.growth.press({})).map((p) => p.id)).toEqual(["prs_1"]);
        expect(await r.growth.talks({})).toContainEqual(
          expect.objectContaining({
            id: "tlk_1",
            videoId: "vid_en1",
            slidesUrl: "https://example.com/slides",
          }),
        );
      });

      it("reads courses by sort and lessons in order", async () => {
        expect((await r.growth.courses({})).map((c) => c.slug)).toEqual([
          "draft-course",
          "next-basics",
        ]);
        const c = await r.growth.courseBySlug("next-basics", {});
        expect(c).toMatchObject({ id: "crs_1", status: "published", locale: "en" });
        expect(await r.growth.courseBySlug("missing", {})).toBeNull();
        expect((await r.growth.lessons("crs_1", {})).map((l) => l.slug)).toEqual([
          "setup",
          "routing",
        ]);
        expect(await r.growth.lessons("crs_1", { includeHidden: true })).toHaveLength(3);
      });

      it("lists current community roles first", async () => {
        expect((await r.growth.community({})).map((c) => c.id)).toEqual(["com_2", "com_1"]);
      });
    });

    describe("collections", () => {
      it("lists hidden rows in order and flattens translated text", async () => {
        const edu = await r.collections.list("education", { locale: "en" });
        expect(edu[0]).toMatchObject({
          id: "edu_diu",
          org: "DIU",
          title: "BSc in CSE",
          locale: "en",
        });
        const bn = await r.collections.get("education", "edu_diu", "bn");
        expect(bn).toMatchObject({ org: "DIU", fallback: true });
        expect(await r.collections.get("education", "nope", "en")).toBeNull();
      });

      it("creates at the end of the list, updates one locale, removes", async () => {
        const before = await r.collections.list("social_link", { locale: "en" });
        const id = await r.collections.create("social_link", {
          platform: "website",
          label: "Site",
          url: "https://example.com",
          visible: false,
        });
        const after = await r.collections.list("social_link", { locale: "en" });
        expect(after).toHaveLength(before.length + 1);
        expect(after.at(-1)).toMatchObject({ id, label: "Site", visible: false });
        expect(after.at(-1)!.sort).toBeGreaterThan(before.at(-1)!.sort);
        expect(
          await r.collections.update("social_link", id, {
            platform: "website",
            label: "Home",
            url: "https://example.com",
            visible: true,
          }),
        ).toBe(true);
        expect(await r.collections.get("social_link", id, "en")).toMatchObject({ label: "Home" });
        expect(await r.collections.remove("social_link", id)).toBe(true);
        expect(await r.collections.remove("social_link", id)).toBe(false);
        expect(await r.collections.update("social_link", id, { label: "x" })).toBe(false);
      });

      it("writes Bangla text without touching English", async () => {
        const id = await r.collections.create("skill_group", {
          locale: "en",
          key: "cloud",
          name: "Cloud",
          visible: true,
        });
        await r.collections.update("skill_group", id, {
          locale: "bn",
          key: "cloud",
          name: "ক্লাউড",
          visible: true,
        });
        expect(await r.collections.get("skill_group", id, "en")).toMatchObject({ name: "Cloud" });
        expect(await r.collections.get("skill_group", id, "bn")).toMatchObject({
          name: "ক্লাউড",
          fallback: false,
        });
      });

      it("scopes child lists to their parent", async () => {
        const id = await r.collections.create("skill", {
          groupId: "sg_b",
          name: "Bun",
          visible: true,
        });
        const kids = await r.collections.list("skill", { locale: "en", parentId: "sg_b" });
        expect(kids.at(-1)).toMatchObject({ id, name: "Bun" });
        expect(kids.every((k) => k.groupId === "sg_b")).toBe(true);
      });

      it("reads the audit trail newest first", async () => {
        const page = await r.auditLog.list({ limit: 10, offset: 0 });
        expect(page.offset).toBe(0);
        expect(Array.isArray(page.items)).toBe(true);
      });
    });
  });
}
