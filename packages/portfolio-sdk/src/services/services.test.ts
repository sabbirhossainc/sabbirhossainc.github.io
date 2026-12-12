import { beforeEach, describe, expect, it } from "vitest";
import { createPortfolioClient } from "../client";
import { DomainError, toResult } from "../domain/errors";
import { mintOwner } from "../domain/owner";
import { FIXTURE_NOW, memoryDeps } from "../testing";
import { FlagService } from "./flag";
import { MIN_FILL_MS } from "./inbox";
import { draftFromRepo } from "./project-import";
import { readingMinutes } from "./article";

const owner = mintOwner("usr_owner");
let env: ReturnType<typeof memoryDeps>;
let sdk: ReturnType<typeof createPortfolioClient>;

beforeEach(() => {
  env = memoryDeps({ now: FIXTURE_NOW });
  sdk = createPortfolioClient(env.deps);
});

const projectForm = (over: Record<string, unknown> = {}) => ({
  locale: "en",
  slug: "new-project",
  title: "New project",
  summary: "A thing",
  liveUrl: "https://example.netlify.app/",
  ...over,
});

describe("public reads", () => {
  it("hides draft projects from the archive and from slug lookups", async () => {
    expect((await sdk.public.projects.list("en")).map((p) => p.slug)).not.toContain("draft-one");
    await expect(sdk.public.projects.bySlug("draft-one", "en")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("blanks the CGPA when its toggle is off, but the admin still sees it", async () => {
    expect((await sdk.public.profile.education("en"))[0]?.cgpa).toBeNull();
    expect((await sdk.admin(owner).profile.education("en"))[0]?.cgpa).toBe("3.14");
  });

  it("caps the article page size", async () => {
    const p = await sdk.public.articles.list("en", { limit: 500 });
    expect(p.limit).toBe(50);
  });
});

describe("admin writes", () => {
  it("creates a project, audits it and invalidates the projects tag", async () => {
    const id = await sdk.admin(owner).projects.create(projectForm({ featuredRank: 2 }));
    expect(env.audit.entries.at(-1)).toMatchObject({
      actorId: "usr_owner",
      action: "project.create",
      entityId: id,
    });
    expect(env.cache.tags).toContain("projects");
    const featured = await sdk.public.projects.featured("en");
    expect(featured.map((p) => p.slug)).toEqual(["dua-rakaah", "new-project", "cognition-x"]);
  });

  it("refuses a duplicate slug with a field error", async () => {
    const r = await toResult(() =>
      sdk.admin(owner).projects.create(projectForm({ slug: "photo-booth" })),
    );
    expect(r).toMatchObject({
      ok: false,
      code: "CONFLICT",
      fieldErrors: { slug: ["Already used"] },
    });
  });

  it("refuses a private repo with a public source link", async () => {
    const r = await toResult(() =>
      sdk
        .admin(owner)
        .projects.create(projectForm({ repoPrivate: true, sourceUrl: "https://github.com/a/b" })),
    );
    expect(r).toMatchObject({
      ok: false,
      code: "VALIDATION",
      fieldErrors: { sourceUrl: expect.any(Array) },
    });
  });

  it("refuses a phone number in public text (D56)", async () => {
    const r = await toResult(() =>
      sdk.admin(owner).projects.create(projectForm({ summary: "Call +880 1712-345678" })),
    );
    expect(r).toMatchObject({ ok: false, code: "VALIDATION" });
  });

  it("locks hand-edited fields of a GitHub project", async () => {
    await sdk.admin(owner).projects.update(
      "prj_cx",
      projectForm({
        slug: "cognition-x",
        title: "CognitionX AI",
        summary: "AI chat app",
        liveUrl: "https://cognition-x.netlify.app/",
        year: 2025,
      }),
    );
    const p = (await sdk.admin(owner).projects.list("en")).find((x) => x.id === "prj_cx");
    expect(p?.lockedFields).toEqual(["title"]);
    expect(p?.title).toBe("CognitionX AI");
  });

  it("keeps Bangla when English is edited, and the reverse", async () => {
    await sdk.admin(owner).projects.update(
      "prj_dua",
      projectForm({
        slug: "dua-rakaah",
        title: "Dua and Rakaah",
        liveUrl: "https://dua-rakaah.netlify.app/",
        year: 2025,
      }),
    );
    expect((await sdk.public.projects.bySlug("dua-rakaah", "bn")).title).toBe("দোয়া ও রাকাআত");
  });

  it("validates feature rank 1–5", async () => {
    await expect(sdk.admin(owner).projects.setFeatured("prj_cz", 6)).rejects.toBeInstanceOf(
      DomainError,
    );
  });

  it("publishes an article with reading time and the publish date", async () => {
    const id = await sdk.admin(owner).articles.create({
      locale: "en",
      slug: "first",
      title: "First post",
      bodyMd: "word ".repeat(450),
      status: "published",
      tags: ["nextjs"],
    });
    const a = await sdk.public.articles.bySlug("first", "en");
    expect(a).toMatchObject({ id, readingMin: 2, publishedAt: FIXTURE_NOW, tags: ["nextjs"] });
  });

  it("asks for a date when scheduling", async () => {
    const r = await toResult(() =>
      sdk.admin(owner).articles.create({
        locale: "en",
        slug: "x",
        title: "Later",
        bodyMd: "b",
        status: "scheduled",
      }),
    );
    expect(r).toMatchObject({ ok: false, fieldErrors: { publishAt: ["Pick a publish date"] } });
  });

  it("cron publishes due scheduled posts once", async () => {
    expect(await sdk.system.publishDue()).toBe(1);
    expect((await sdk.public.articles.list("en")).items.map((a) => a.slug)).toContain("due-post");
    expect(await sdk.system.publishDue()).toBe(0);
    expect(env.audit.entries.at(-1)).toMatchObject({
      actorId: null,
      action: "article.publish_scheduled",
    });
  });

  it("toggles and reorders through one generic path, with tags per list", async () => {
    await sdk
      .admin(owner)
      .sections.setVisible({ list: "section", id: "home.talks", visible: true });
    await sdk
      .admin(owner)
      .sections.reorder({ list: "skill_group", ids: ["sg_b", "sg_a", "sg_hidden"] });
    expect(env.cache.tags).toEqual(expect.arrayContaining(["sections", "site", "skills"]));
    expect((await sdk.public.profile.skills("en"))[0]?.key).toBe("backend");
    await expect(
      sdk.admin(owner).sections.setVisible({ list: "project", id: "nope", visible: true }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("validates settings by key", async () => {
    await sdk.admin(owner).settings.set("site.theme", "brittany");
    expect(await sdk.public.settings.get("site.theme")).toBe("brittany");
    await expect(sdk.admin(owner).settings.set("theme.default", "neon")).rejects.toBeTruthy();
  });

  it("flag writes refresh the shared site tag", async () => {
    await sdk.admin(owner).flags.set({ key: "page.talks", state: "coming_soon" });
    expect(await sdk.public.flags.state("page.talks")).toBe("coming_soon");
    expect(env.cache.tags).toEqual(expect.arrayContaining(["flags", "site"]));
  });
});

describe("flag access", () => {
  const visitor = { isOwner: false };
  const me = { isOwner: true };
  it("maps the four states for visitors and the owner", () => {
    expect(FlagService.access("live", visitor)).toBe("render");
    expect(FlagService.access("preview", visitor)).toBe("not_found");
    expect(FlagService.access("preview", me)).toBe("render");
    expect(FlagService.access("coming_soon", visitor)).toBe("coming_soon");
    expect(FlagService.access("hidden", me)).toBe("not_found");
    expect(FlagService.inNav("coming_soon", visitor)).toBe(false);
    expect(FlagService.inNav("preview", me)).toBe(true);
  });
  it("treats an unknown flag as hidden", async () => {
    expect(await sdk.public.flags.state("page.nothing")).toBe("hidden");
  });
});

describe("contact inbox", () => {
  const form = (over: Record<string, unknown> = {}) => ({
    name: "Visitor",
    email: "v@example.com",
    body: "Hello, I'd like to talk about a project.",
    startedAt: FIXTURE_NOW.getTime() - MIN_FILL_MS - 1,
    ...over,
  });
  const ctx = { ipHash: "ip1", humanVerified: true };

  it("stores a message and emails the owner", async () => {
    await sdk.public.inbox.submit(form(), ctx);
    expect(await sdk.admin(owner).inbox.unreadCount()).toBe(1);
    expect(env.email.sent[0]).toMatchObject({ to: "owner@example.com", replyTo: "v@example.com" });
  });

  it("stores honeypot and too-fast messages as spam without email, same answer", async () => {
    expect(
      await sdk.public.inbox.submit(form({ website: "", startedAt: FIXTURE_NOW.getTime() }), ctx),
    ).toEqual({ received: true });
    const spam = await sdk.admin(owner).inbox.list({ status: "spam" });
    expect(spam.items[0]?.spamReasons).toEqual(["too_fast"]);
    expect(env.email.sent).toHaveLength(0);
  });

  it("refuses without the Turnstile check and after five messages an hour", async () => {
    await expect(
      sdk.public.inbox.submit(form(), { ...ctx, humanVerified: false }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    for (let i = 0; i < 5; i++) await sdk.public.inbox.submit(form(), ctx);
    await expect(sdk.public.inbox.submit(form(), ctx)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
  });
});

describe("search", () => {
  it("finds published projects and posts, never drafts", async () => {
    const hits = await sdk.public.search({ q: "post", locale: "en" });
    expect(hits.map((h) => h.slug).sort()).toEqual(["newer-post", "older-post"]);
    expect(await sdk.public.search({ q: "draft", locale: "en" })).toEqual([]);
    expect((await sdk.public.search({ q: "ai chat", locale: "en" }))[0]).toMatchObject({
      kind: "project",
      slug: "cognition-x",
    });
  });
});

describe("media", () => {
  it("uploads with alt text and cleans up storage on delete", async () => {
    const m = await sdk.admin(owner).media.upload({
      name: "a.webp",
      mime: "image/webp",
      body: new Uint8Array(10),
      alt: "Screenshot",
    });
    expect(env.storage.objects.has(m.storageKey)).toBe(true);
    await sdk.admin(owner).media.remove(m.id);
    expect(env.storage.objects.size).toBe(0);
  });
  it("sets and clears a project's card image, and the form save keeps it", async () => {
    const admin = sdk.admin(owner);
    const m = await admin.media.upload({
      name: "c.webp",
      mime: "image/webp",
      body: new Uint8Array(10),
      alt: "Cover",
    });
    const id = await admin.projects.create(projectForm());
    await admin.projects.setCover(id, m.id);
    expect((await admin.projects.get(id, "en")).coverId).toBe(m.id);
    await admin.projects.update(id, projectForm({ title: "Renamed" }));
    expect((await admin.projects.get(id, "en")).coverId).toBe(m.id);
    await admin.projects.setCover(id, null);
    expect((await admin.projects.get(id, "en")).coverId).toBeNull();
    await expect(admin.projects.setCover("prj_missing", m.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
  it("sets and clears the profile photo, and the profile form save keeps it", async () => {
    const admin = sdk.admin(owner);
    const m = await admin.media.upload({
      name: "me.webp",
      mime: "image/webp",
      body: new Uint8Array(10),
      alt: "Portrait",
    });
    await admin.profile.setAvatar(m.id);
    const p = await sdk.public.profile.get("en");
    expect(p.avatarId).toBe(m.id);
    await admin.profile.save({ ...p, locale: "en" });
    expect((await sdk.public.profile.get("en")).avatarId).toBe(m.id);
    await admin.profile.setAvatar(null);
    expect((await sdk.public.profile.get("en")).avatarId).toBeNull();
  });
  it("refuses a missing alt text or an unknown type before storing", async () => {
    await expect(
      sdk
        .admin(owner)
        .media.upload({ name: "a", mime: "image/webp", body: new Uint8Array(1), alt: " " }),
    ).rejects.toBeTruthy();
    await expect(
      sdk
        .admin(owner)
        .media.upload({ name: "a", mime: "text/html", body: new Uint8Array(1), alt: "x" }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    expect(env.storage.objects.size).toBe(0);
  });
});

describe("analytics", () => {
  const ctx = {
    ip: "1.2.3.4",
    userAgent: "Mozilla/5.0 (iPhone) Safari/604.1",
    country: "BD",
    host: "sabbirhossain.dev",
  };
  it("records a pageview without the IP, with a daily-salted hash", async () => {
    expect(
      await sdk.public.analytics.track(
        { type: "pageview", path: "/blog?x=1", referrer: "https://google.com/" },
        ctx,
      ),
    ).toBe(true);
    const e = env.events.events[0]!;
    expect(e).toMatchObject({
      path: "/blog",
      refHost: "google.com",
      device: "mobile",
      browser: "Safari",
    });
    expect(Object.keys(e)).not.toContain("ip");
    expect(e.visitorHash).toContain("2026-12-09");
  });
  it("drops bots, internal referrers and bad input", async () => {
    expect(
      await sdk.public.analytics.track(
        { type: "pageview", path: "/" },
        { ...ctx, userAgent: "Googlebot/2.1" },
      ),
    ).toBe(false);
    expect(await sdk.public.analytics.track({ type: "nope", path: "/" }, ctx)).toBe(false);
    await sdk.public.analytics.track(
      { type: "pageview", path: "/", referrer: "https://sabbirhossain.dev/blog" },
      ctx,
    );
    expect(env.events.events.at(-1)?.refHost).toBeNull();
  });
});

describe("MFA", () => {
  const { userId, sessionId } = { userId: "usr_owner", sessionId: "ses_owner" };
  it("enrols TOTP, then marks the session and reports freshness", async () => {
    const mfa = sdk.internal.mfa();
    expect(await mfa.factorStatus(sessionId)).toBe("missing");
    const { uri } = await mfa.beginTotp(userId, "sabbir");
    expect(uri).toMatch(/^otpauth:\/\/totp\//);
    await mfa.verifyTotp(userId, sessionId, "123456");
    expect(await mfa.hasTotp(userId)).toBe(true);
    expect(await mfa.factorStatus(sessionId)).toBe("ok");
    env.clock.advance(11 * 60_000);
    expect(await mfa.factorStatus(sessionId, { fresh: true })).toBe("stale");
    expect(await mfa.factorStatus(sessionId)).toBe("ok");
    env.clock.advance(12 * 3_600_000);
    expect(await mfa.factorStatus(sessionId)).toBe("stale");
  });

  it("locks out after five wrong codes and audits it", async () => {
    const mfa = sdk.internal.mfa();
    await mfa.beginTotp(userId, "sabbir");
    for (let i = 0; i < 5; i++)
      await expect(mfa.verifyTotp(userId, sessionId, "000000")).rejects.toMatchObject({
        code: "VALIDATION",
      });
    await expect(mfa.verifyTotp(userId, sessionId, "123456")).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
    expect(env.audit.entries.some((e) => e.action === "mfa.lockout")).toBe(true);
  });

  it("backup codes work once each", async () => {
    const mfa = sdk.internal.mfa();
    const codes = await mfa.regenerateBackupCodes(userId);
    expect(codes).toHaveLength(10);
    expect(await mfa.verifyBackupCode(userId, sessionId, codes[0]!)).toEqual({ remaining: 9 });
    await expect(mfa.verifyBackupCode(userId, sessionId, codes[0]!)).rejects.toMatchObject({
      code: "VALIDATION",
    });
  });
});

describe("passkeys", () => {
  const { userId, sessionId } = { userId: "usr_owner", sessionId: "ses_owner" };
  const register = async (credentialId: string, name?: string) => {
    const mfa = sdk.internal.mfa();
    const { options, state } = await mfa.beginPasskeyRegistration(userId, sessionId, "sabbir");
    const { challenge } = options as { challenge: string };
    return mfa.finishPasskeyRegistration(userId, sessionId, {
      state,
      response: { challenge, credentialId },
      name,
    });
  };

  it("registers, lists, verifies and removes a passkey", async () => {
    const mfa = sdk.internal.mfa();
    await register("cred-a", "  Laptop  ");
    const f = await mfa.factors(userId);
    expect(f.passkeys.map((p) => p.name)).toEqual(["Laptop"]);
    expect(env.audit.entries.at(-1)?.action).toBe("mfa.passkey.add");

    const { options, state } = await mfa.beginPasskeyAuthentication(userId, "ses_new");
    const { challenge } = options as { challenge: string };
    await mfa.finishPasskeyAuthentication(userId, "ses_new", {
      state,
      response: { challenge, credentialId: "cred-a", counter: 1 },
    });
    expect(await mfa.factorStatus("ses_new")).toBe("ok");

    await mfa.removePasskey(userId, f.passkeys[0]!.id);
    expect((await mfa.factors(userId)).passkeys).toEqual([]);
    await expect(mfa.beginPasskeyAuthentication(userId, sessionId)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("refuses a challenge from another session, ceremony or after it expires", async () => {
    const mfa = sdk.internal.mfa();
    await register("cred-b");
    const { options, state } = await mfa.beginPasskeyAuthentication(userId, sessionId);
    const { challenge } = options as { challenge: string };
    const response = { challenge, credentialId: "cred-b", counter: 1 };
    await expect(
      mfa.finishPasskeyAuthentication(userId, "ses_other", { state, response }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(
      mfa.finishPasskeyRegistration(userId, sessionId, { state, response }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(
      mfa.finishPasskeyAuthentication(userId, sessionId, { state: "garbage", response }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    env.clock.advance(6 * 60_000);
    await expect(
      mfa.finishPasskeyAuthentication(userId, sessionId, { state, response }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    expect(await mfa.factorStatus(sessionId)).toBe("missing");
  });

  it("refuses a replayed counter and a duplicate registration", async () => {
    const mfa = sdk.internal.mfa();
    await register("cred-c");
    await expect(register("cred-c")).rejects.toMatchObject({ code: "CONFLICT" });
    const { options, state } = await mfa.beginPasskeyAuthentication(userId, sessionId);
    const { challenge } = options as { challenge: string };
    await expect(
      mfa.finishPasskeyAuthentication(userId, sessionId, {
        state,
        response: { challenge, credentialId: "cred-c", counter: 0 },
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("can't remove another user's passkey", async () => {
    await register("cred-d");
    const [p] = (await sdk.internal.mfa().factors(userId)).passkeys;
    await expect(sdk.internal.mfa().removePasskey("usr_other", p!.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});

describe("project import", () => {
  it("drafts a review form from a repo", () => {
    const d = draftFromRepo({
      id: 1,
      fullName: "sabbirhossainc/photo-booth",
      name: "photo-booth",
      description: "Photo sharing",
      language: "TypeScript",
      stars: 3,
      updatedAt: FIXTURE_NOW,
      private: false,
      homepage: "https://photobooth-hub.netlify.app",
      htmlUrl: "https://github.com/sabbirhossainc/photo-booth",
      topics: [],
      languages: {},
      readmeMd: "# Photo Booth",
      dependencies: [],
      images: [],
      createdAt: new Date("2025-03-01"),
    });
    expect(d).toMatchObject({
      slug: "photo-booth",
      title: "Photo Booth",
      year: 2025,
      deployProvider: "netlify",
      origin: "github",
    });
  });

  it("sync respects locked fields and records what changed", async () => {
    env.deps.repoProvider.getRepo = async () => ({
      etag: 'W/"2"',
      repo: {
        id: 9,
        fullName: "sabbirhossainc/cognition-x",
        name: "cognition-x",
        description: "New description",
        language: "TypeScript",
        stars: 12,
        updatedAt: FIXTURE_NOW,
        private: false,
        homepage: "https://cx.example.com",
        htmlUrl: "https://github.com/sabbirhossainc/cognition-x",
        topics: ["ai", "nextjs"],
        languages: { TypeScript: 1 },
        readmeMd: "# CX",
        dependencies: [],
        images: [],
        createdAt: FIXTURE_NOW,
      },
    });
    await env.deps.repos.projects.updateBase("prj_cx", { lockedFields: ["liveUrl"] });
    const changed = await sdk.admin(owner).imports.sync("token", "prj_cx");
    expect(changed).toEqual(["topics", "summary"]);
    const p = (await sdk.admin(owner).projects.list("en")).find((x) => x.id === "prj_cx")!;
    expect(p).toMatchObject({
      stars: 12,
      liveUrl: "https://cognition-x.netlify.app/",
      summary: "New description",
      readmeEtag: 'W/"2"',
    });
  });
});

describe("helpers", () => {
  it("reading time", () => {
    expect(readingMinutes("")).toBe(0);
    expect(readingMinutes("one two")).toBe(1);
    expect(readingMinutes("w ".repeat(1000))).toBe(5);
  });
  it("toResult hides unknown errors", async () => {
    let logged: unknown;
    const r = await toResult(
      async () => {
        throw new Error("SQLITE_BUSY: secret detail");
      },
      (e) => (logged = e),
    );
    expect(r).toEqual({ ok: false, code: "INTERNAL", message: "Something went wrong" });
    expect(logged).toBeInstanceOf(Error);
  });
});

describe("collections", () => {
  it("creates through the schema, audits and invalidates the kind's tags", async () => {
    const a = sdk.admin(owner).collections;
    const id = await a.create("talk", {
      title: "Server actions",
      event: "DIU CSE Club",
      date: "2027-02-01",
    });
    expect(env.audit.entries.at(-1)).toMatchObject({ action: "talk.create", entityId: id });
    expect(await a.get("talk", id, "en")).toMatchObject({ role: "speaker", visible: true });
    const page = await a.list("talk", "en");
    expect(page.map((t) => t.id)).toContain(id);
    const audit = await sdk.admin(owner).audit.list({ entity: "talk" });
    expect(audit.items[0]).toMatchObject({ action: "talk.create" });
  });

  it("refuses bad input, phone numbers and a missing parent", async () => {
    const a = sdk.admin(owner).collections;
    const bad = await toResult(() => a.create("talk", { title: "", event: "X", date: "soon" }));
    expect(bad).toMatchObject({ ok: false, code: "VALIDATION" });
    if (!bad.ok) expect(Object.keys(bad.fieldErrors ?? {})).toEqual(["title", "date"]);
    const phone = await toResult(() =>
      a.create("testimonial", { locale: "en", author: "A", quote: "Call 01712-345-678" }),
    );
    expect(phone).toMatchObject({ ok: false, code: "VALIDATION" });
    const orphan = await toResult(() => a.create("skill", { groupId: "missing", name: "Go" }));
    expect(orphan).toMatchObject({ ok: false, code: "VALIDATION" });
    await expect(a.remove("talk", "missing")).rejects.toBeInstanceOf(DomainError);
  });
});

describe("résumé", () => {
  const pdf = (text: string) => ({
    name: "cv.pdf",
    mime: "application/pdf",
    body: new TextEncoder().encode(text),
  });

  it("allows a phone number and an email address, and publishes a new version", async () => {
    const a = sdk.admin(owner).resume;
    const withPhone = await a.upload(pdf("Call +880 1712 345678"));
    expect(withPhone.version).toBeGreaterThan(0);
    const withEmail = await a.upload(pdf("Mail OWNER@example.com"));
    expect(withEmail.version).toBeGreaterThan(0);
    await expect(a.upload({ ...pdf("ok"), mime: "image/png" })).rejects.toMatchObject({
      code: "VALIDATION",
    });
    const first = await a.upload(pdf("Md. Sabbir Hossain, sabbirhossain.dev/contact"));
    const second = await a.upload(pdf("Md. Sabbir Hossain, version two"));
    expect(second.version).toBe(first.version + 1);
    const served = await sdk.public.resume();
    expect(served).toMatchObject({ version: second.version, mime: "application/pdf" });
    expect(new TextDecoder().decode(served!.body)).toContain("version two");
  });
});
