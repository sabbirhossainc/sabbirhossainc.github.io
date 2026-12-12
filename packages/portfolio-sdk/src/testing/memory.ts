/**
 * In-memory adapters for every port. Used by service unit tests and as the
 * reference implementation in the shared contract suite.
 */
import type {
  Article,
  ArticleSummary,
  ContactMessage,
  Education,
  Experience,
  Flag,
  ListKind,
  Media,
  Profile,
  Project,
  ProjectBase,
  ProjectText,
  Section,
  SkillGroup,
  SocialLink,
} from "../domain/entities";
import type {
  Award,
  CommunityRole,
  Course,
  Lesson,
  PressMention,
  Talk,
  Video,
} from "../domain/growth";
import {
  type Locale,
  type Localized,
  localize,
  pickForAdmin,
  pickTranslation,
} from "../domain/locale";
import type {
  AuditEntry,
  AnalyticsStore,
  AuditLog,
  CacheInvalidator,
  Clock,
  DeployProviderFactory,
  EmailMessage,
  EmailProvider,
  EventSink,
  Hasher,
  ImageFetcher,
  Otp,
  WebAuthn,
  PasskeyCredential,
  RateLimiter,
  SecretBox,
  StorageProvider,
  TrackedEvent,
  PdfText,
  Range,
} from "../ports/infra";
import type {
  ArticleReader,
  ArticleText,
  ArticleWriter,
  FlagRepository,
  GrowthReader,
  InboxRepository,
  IntegrationTokenRepository,
  IntegrationTokenRow,
  ListOrdering,
  MediaRepository,
  MfaRepository,
  PasskeyRecord,
  NewArticle,
  NewProject,
  ProfileReader,
  ProfileWriter,
  ProjectReader,
  ProjectWriter,
  SectionRepository,
  SettingRepository,
} from "../ports/repositories";
import type { ExperienceInput, MediaInput, ProfileInput } from "../schemas";
import {
  COLLECTION_PARENT,
  COLLECTION_TEXT,
  type CollectionKind,
  type CollectionRow,
} from "../domain/collections";
import type { AuditReader, AuditRecord, CollectionRepository } from "../ports/repositories";
import { DomainError } from "../domain/errors";
import type { Fixture } from "./fixture";

type Tr<T> = T & { locale: Locale; visible: boolean };
const clone = <T>(v: T): T => structuredClone(v);
const bySort = <T extends { sort: number }>(a: T, b: T) => a.sort - b.sort;
const rowsOf = <T>(i18n: Partial<Record<Locale, T & { visible?: boolean }>>): Tr<T>[] =>
  (Object.entries(i18n) as [Locale, T & { visible?: boolean }][])
    .filter(([, v]) => v)
    .map(([locale, v]) => ({ ...v, locale, visible: v.visible ?? true }));

let seq = 0;
export const memId = (p = "id") => `${p}_${(++seq).toString(36)}_${Date.now().toString(36)}`;

export class MemoryStore {
  profile: {
    id: string;
    openToWork: boolean;
    avatarId: string | null;
    resumeId: string | null;
    tr: Tr<Omit<Profile, "id" | "openToWork" | "avatarId" | "resumeId">>[];
  } | null = null;
  socials: SocialLink[] = [];
  experience: {
    base: Omit<Experience, "company" | "role" | "location" | "summaryMd" | "bullets" | "note">;
    tr: Tr<Pick<Experience, "company" | "role" | "location" | "summaryMd" | "bullets" | "note">>[];
  }[] = [];
  education: {
    base: Omit<Education, "org" | "title" | "location">;
    tr: Tr<Pick<Education, "org" | "title" | "location">>[];
  }[] = [];
  groups: {
    id: string;
    key: string;
    visible: boolean;
    sort: number;
    tr: Tr<{ name: string }>[];
  }[] = [];
  skills: { id: string; groupId: string; name: string; visible: boolean; sort: number }[] = [];
  projects: { base: ProjectBase; tr: Tr<Omit<ProjectText, "visible">>[] }[] = [];
  articles: {
    base: NewArticle & { id: string; visible: boolean; sort: number };
    tr: Tr<Omit<ArticleText, "visible">>[];
    tags: string[];
  }[] = [];
  flags = new Map<string, Flag>();
  sections: Section[] = [];
  growth: Fixture["growth"] = {
    videos: [],
    talks: [],
    courses: [],
    lessons: [],
    awards: [],
    press: [],
    community: [],
  };
  settings = new Map<string, unknown>();
  media = new Map<string, Media>();
  messages: ContactMessage[] = [];
  totp = new Map<string, { secretSealed: string; confirmedAt: Date | null }>();
  backup: { id: string; userId: string; hash: string; usedAt: Date | null }[] = [];
  sessionMfa = new Map<string, { method: string; verifiedAt: Date }>();
  githubIds = new Map<string, string>();
  passkeys: PasskeyRecord[] = [];
  testimonials: {
    base: Record<string, unknown> & { id: string; visible: boolean; sort: number };
    tr: Tr<Record<string, unknown>>[];
  }[] = [];
  audit: AuditRecord[] = [];

  static from(f: Fixture): MemoryStore {
    const s = new MemoryStore();
    s.profile = {
      id: f.profile.id,
      openToWork: f.profile.openToWork,
      avatarId: null,
      resumeId: null,
      tr: rowsOf(f.profile.i18n),
    };
    s.socials = clone(f.socials);
    s.experience = f.experience.map(({ i18n, ...b }) => ({
      base: { ...b, logoId: null },
      tr: rowsOf(clone(i18n)),
    }));
    s.education = f.education.map(({ i18n, ...b }) => ({ base: b, tr: rowsOf(clone(i18n)) }));
    for (const g of f.skillGroups) {
      s.groups.push({ id: g.id, key: g.key, visible: g.visible, sort: g.sort, tr: rowsOf(g.i18n) });
      for (const k of g.skills) s.skills.push({ ...k, groupId: g.id });
    }
    s.projects = f.projects.map((p) => ({
      base: { ...clone(p.base), lastSyncedAt: null },
      tr: rowsOf(clone(p.i18n)),
    }));
    s.articles = f.articles.map((a) => ({
      base: clone(a.base),
      tr: rowsOf(clone(a.i18n)),
      tags: [...a.tags],
    }));
    for (const fl of f.flags) s.flags.set(fl.key, { ...fl });
    s.sections = clone(f.sections);
    for (const [k, v] of Object.entries(f.settings)) s.settings.set(k, clone(v));
    s.githubIds.set(f.owner.userId, f.owner.githubId);
    s.growth = clone(f.growth);
    return s;
  }
}

export class MemoryProfileRepo implements ProfileReader, ProfileWriter {
  constructor(private s: MemoryStore) {}

  async get(o: { locale: Locale; includeHidden?: boolean }): Promise<Localized<Profile> | null> {
    const p = this.s.profile;
    if (!p) return null;
    const pick = o.includeHidden ? pickForAdmin(p.tr, o.locale) : pickTranslation(p.tr, o.locale);
    if (!pick) return null;
    const { tr: _t, ...base } = p;
    return clone(localize(base, pick, o.locale));
  }
  async socialLinks(o: { includeHidden?: boolean }) {
    return clone(this.s.socials.filter((l) => o.includeHidden || l.visible).sort(bySort));
  }
  async experience(o: { locale: Locale; includeHidden?: boolean }) {
    return this.s.experience
      .filter((e) => o.includeHidden || e.base.visible)
      .sort((a, b) => bySort(a.base, b.base))
      .flatMap((e) => {
        const pick = o.includeHidden
          ? pickForAdmin(e.tr, o.locale)
          : pickTranslation(e.tr, o.locale);
        return pick ? [clone(localize(e.base, pick, o.locale))] : [];
      });
  }
  async education(o: { locale: Locale; includeHidden?: boolean }) {
    return this.s.education
      .filter((e) => o.includeHidden || e.base.visible)
      .sort((a, b) => bySort(a.base, b.base))
      .flatMap((e) => {
        const pick = o.includeHidden
          ? pickForAdmin(e.tr, o.locale)
          : pickTranslation(e.tr, o.locale);
        return pick ? [clone(localize(e.base, pick, o.locale))] : [];
      });
  }
  async skills(o: { locale: Locale; includeHidden?: boolean }): Promise<Localized<SkillGroup>[]> {
    return this.s.groups
      .filter((g) => o.includeHidden || g.visible)
      .sort(bySort)
      .flatMap((g) => {
        const pick = o.includeHidden
          ? pickForAdmin(g.tr, o.locale)
          : pickTranslation(g.tr, o.locale);
        if (!pick) return [];
        const skills = this.s.skills
          .filter((k) => k.groupId === g.id && (o.includeHidden || k.visible))
          .sort(bySort)
          .map(({ groupId: _g, ...k }) => k);
        const { tr: _t, ...base } = g;
        return [clone(localize({ ...base, skills }, pick, o.locale))];
      });
  }
  async saveProfile(i: ProfileInput) {
    const p = this.s.profile;
    if (!p) throw new Error("no profile row");
    p.openToWork = i.openToWork;
    const row = {
      locale: i.locale,
      visible: true,
      name: i.name,
      headline: i.headline,
      stackLine: i.stackLine,
      tagline: i.tagline,
      bioMd: i.bioMd,
      location: i.location,
      knownFor: i.knownFor,
    };
    p.tr = [...p.tr.filter((t) => t.locale !== i.locale), row];
  }
  async setAvatar(mediaId: string | null) {
    const p = this.s.profile;
    if (!p) throw new Error("no profile row");
    p.avatarId = mediaId;
  }
  async createExperience(i: ExperienceInput) {
    const id = memId("exp");
    const sort = Math.max(-1, ...this.s.experience.map((e) => e.base.sort)) + 1;
    this.s.experience.push({
      base: {
        id,
        kind: i.kind,
        start: i.start,
        end: i.end,
        url: i.url,
        logoId: null,
        visible: i.visible,
        sort,
      },
      tr: [
        {
          locale: i.locale,
          visible: true,
          company: i.company,
          role: i.role,
          location: i.location,
          summaryMd: i.summaryMd,
          bullets: i.bullets,
          note: i.note,
        },
      ],
    });
    return id;
  }
  async updateExperience(id: string, i: ExperienceInput) {
    const e = this.s.experience.find((x) => x.base.id === id);
    if (!e) throw new Error("not found");
    Object.assign(e.base, {
      kind: i.kind,
      start: i.start,
      end: i.end,
      url: i.url,
      visible: i.visible,
    });
    e.tr = [
      ...e.tr.filter((t) => t.locale !== i.locale),
      {
        locale: i.locale,
        visible: true,
        company: i.company,
        role: i.role,
        location: i.location,
        summaryMd: i.summaryMd,
        bullets: i.bullets,
        note: i.note,
      },
    ];
  }
  async removeExperience(id: string) {
    this.s.experience = this.s.experience.filter((e) => e.base.id !== id);
  }
}

export class MemoryProjectRepo implements ProjectReader, ProjectWriter {
  constructor(private s: MemoryStore) {}
  private one(
    p: MemoryStore["projects"][number],
    locale: Locale,
    includeHidden?: boolean,
  ): Localized<Project> | null {
    const pick = includeHidden ? pickForAdmin(p.tr, locale) : pickTranslation(p.tr, locale);
    return pick ? clone(localize(p.base, pick, locale)) : null;
  }
  async list(o: { locale: Locale; includeHidden?: boolean }) {
    return this.s.projects
      .filter((p) => o.includeHidden || p.base.visible)
      .sort((a, b) => bySort(a.base, b.base))
      .flatMap((p) => this.one(p, o.locale, o.includeHidden) ?? []);
  }
  async featured(locale: Locale) {
    return this.s.projects
      .filter((p) => p.base.visible && p.base.featuredRank !== null)
      .sort((a, b) => a.base.featuredRank! - b.base.featuredRank!)
      .flatMap((p) => this.one(p, locale) ?? []);
  }
  async findBySlug(slug: string, o: { locale: Locale; includeHidden?: boolean }) {
    const p = this.s.projects.find(
      (x) => x.base.slug === slug && (o.includeHidden || x.base.visible),
    );
    return p ? this.one(p, o.locale, o.includeHidden) : null;
  }
  async findById(id: string, o: { locale: Locale; includeHidden?: boolean }) {
    const p = this.s.projects.find((x) => x.base.id === id && (o.includeHidden || x.base.visible));
    return p ? this.one(p, o.locale, o.includeHidden) : null;
  }
  async findBySourceRepo(fullName: string) {
    const p = this.s.projects.find(
      (x) => x.base.sourceRepo?.toLowerCase() === fullName.toLowerCase(),
    );
    return p ? clone(p.base) : null;
  }
  async slugExists(slug: string, exceptId?: string) {
    return this.s.projects.some((p) => p.base.slug === slug && p.base.id !== exceptId);
  }
  async create(base: NewProject, locale: Locale, t: ProjectText) {
    const id = memId("prj");
    const sort = base.sort ?? Math.max(-1, ...this.s.projects.map((p) => p.base.sort)) + 1;
    this.s.projects.push({
      base: {
        ...clone(base),
        id,
        sort,
        repoId: base.repoId ?? null,
        readmeEtag: null,
        lastSyncedAt: null,
      },
      tr: [{ ...t, locale }],
    });
    return id;
  }
  async updateBase(id: string, patch: Partial<Omit<ProjectBase, "id">>) {
    const p = this.s.projects.find((x) => x.base.id === id);
    if (!p) throw new Error("not found");
    Object.assign(p.base, clone(patch));
  }
  async upsertText(id: string, locale: Locale, t: ProjectText) {
    const p = this.s.projects.find((x) => x.base.id === id);
    if (!p) throw new Error("not found");
    p.tr = [...p.tr.filter((r) => r.locale !== locale), { ...t, locale }];
  }
  async setFeaturedRank(id: string, rank: number | null) {
    if (rank !== null)
      for (const p of this.s.projects) if (p.base.featuredRank === rank) p.base.featuredRank = null;
    const p = this.s.projects.find((x) => x.base.id === id);
    if (p) p.base.featuredRank = rank;
  }
  async remove(id: string) {
    this.s.projects = this.s.projects.filter((p) => p.base.id !== id);
  }
}

const isLive = (t: { status: string; publishedAt: Date | null; visible: boolean }, now: Date) =>
  t.status === "published" && t.visible && !!t.publishedAt && t.publishedAt <= now;

export class MemoryArticleRepo implements ArticleReader, ArticleWriter {
  constructor(private s: MemoryStore) {}
  private build(
    a: MemoryStore["articles"][number],
    pick: { row: MemoryStore["articles"][number]["tr"][number]; fallback: boolean },
    locale: Locale,
  ): Localized<Article> {
    return clone(
      localize(
        { ...a.base, tags: [...a.tags].sort() },
        { ...pick, row: { ...pick.row, visible: true } },
        locale,
      ),
    ) as Localized<Article>;
  }
  private livePick(a: MemoryStore["articles"][number], locale: Locale, now: Date) {
    return pickTranslation(
      a.tr.filter((t) => isLive(t, now)),
      locale,
    );
  }
  async listPublished(
    locale: Locale,
    q: { limit?: number; offset?: number; tag?: string; now: Date },
  ) {
    const all = this.s.articles
      .filter((a) => a.base.visible && (!q.tag || a.tags.includes(q.tag)))
      .flatMap((a) => {
        const pick = this.livePick(a, locale, q.now);
        if (!pick) return [];
        const { bodyMd: _b, ...summary } = this.build(a, pick, locale);
        return [summary as Localized<ArticleSummary>];
      })
      .sort((a, b) => b.publishedAt!.getTime() - a.publishedAt!.getTime());
    const limit = q.limit ?? 20;
    const offset = q.offset ?? 0;
    return { items: all.slice(offset, offset + limit), total: all.length, limit, offset };
  }
  async findPublishedBySlug(slug: string, locale: Locale, now: Date) {
    const a = this.s.articles.find((x) => x.base.slug === slug && x.base.visible);
    const pick = a && this.livePick(a, locale, now);
    return a && pick ? this.build(a, pick, locale) : null;
  }
  async findById(id: string, o: { locale: Locale; includeHidden?: boolean }) {
    const a = this.s.articles.find((x) => x.base.id === id && (o.includeHidden || x.base.visible));
    const pick =
      a && (o.includeHidden ? pickForAdmin(a.tr, o.locale) : pickTranslation(a.tr, o.locale));
    return a && pick ? this.build(a, pick, o.locale) : null;
  }
  async listAll(o: { locale: Locale; includeHidden?: boolean }) {
    return this.s.articles
      .filter((a) => o.includeHidden || a.base.visible)
      .flatMap((a) => {
        const pick = pickForAdmin(a.tr, o.locale);
        if (!pick) return [];
        const { bodyMd: _b, ...summary } = this.build(a, pick, o.locale);
        return [summary as Localized<ArticleSummary>];
      });
  }
  async slugExists(slug: string, exceptId?: string) {
    return this.s.articles.some((a) => a.base.slug === slug && a.base.id !== exceptId);
  }
  async dueScheduled(now: Date) {
    return this.s.articles.flatMap((a) =>
      a.tr
        .filter((t) => t.status === "scheduled" && t.publishedAt && t.publishedAt <= now)
        .map((t) => ({ id: a.base.id, locale: t.locale, slug: a.base.slug })),
    );
  }
  async create(base: NewArticle, locale: Locale, t: ArticleText, tags: string[]) {
    const id = memId("art");
    this.s.articles.push({
      base: { ...base, id, visible: true, sort: 0 },
      tr: [{ ...t, locale }],
      tags: [...new Set(tags)],
    });
    return id;
  }
  async updateBase(id: string, patch: Partial<NewArticle>) {
    const a = this.s.articles.find((x) => x.base.id === id);
    if (!a) throw new Error("not found");
    Object.assign(a.base, patch);
  }
  async upsertText(id: string, locale: Locale, t: ArticleText) {
    const a = this.s.articles.find((x) => x.base.id === id);
    if (!a) throw new Error("not found");
    a.tr = [...a.tr.filter((r) => r.locale !== locale), { ...t, locale }];
  }
  async setTags(id: string, tags: string[]) {
    const a = this.s.articles.find((x) => x.base.id === id);
    if (a) a.tags = [...new Set(tags)];
  }
  async setStatus(
    id: string,
    locale: Locale,
    status: ArticleText["status"],
    publishedAt: Date | null,
  ) {
    const t = this.s.articles.find((x) => x.base.id === id)?.tr.find((r) => r.locale === locale);
    if (t) Object.assign(t, { status, publishedAt });
  }
  async remove(id: string) {
    this.s.articles = this.s.articles.filter((a) => a.base.id !== id);
  }
}

export class MemoryFlagRepo implements FlagRepository {
  constructor(private s: MemoryStore) {}
  async list() {
    return [...this.s.flags.values()]
      .map((f) => ({ ...f }))
      .sort((a, b) => a.key.localeCompare(b.key));
  }
  async get(key: string) {
    const f = this.s.flags.get(key);
    return f ? { ...f } : null;
  }
  async set(key: string, state: Flag["state"], note: string) {
    this.s.flags.set(key, { key, state, note });
  }
}

export class MemorySectionRepo implements SectionRepository, ListOrdering {
  constructor(private s: MemoryStore) {}
  async list(page: string, o: { includeHidden?: boolean }) {
    return clone(
      this.s.sections.filter((x) => x.page === page && (o.includeHidden || x.visible)).sort(bySort),
    );
  }
  private items(list: ListKind | "section"): { id: string; visible: boolean; sort: number }[] {
    const s = this.s;
    switch (list) {
      case "section":
        // Sections are keyed by `key`; expose it as `id` without changing the row.
        return s.sections.map((x) => ({
          id: x.key,
          get visible() {
            return x.visible;
          },
          set visible(v: boolean) {
            x.visible = v;
          },
          get sort() {
            return x.sort;
          },
          set sort(v: number) {
            x.sort = v;
          },
        }));
      case "social_link":
        return s.socials;
      case "experience":
        return s.experience.map((e) => e.base);
      case "education":
        return s.education.map((e) => e.base);
      case "skill_group":
        return s.groups;
      case "skill":
        return s.skills;
      case "project":
        return s.projects.map((p) => p.base);
      case "article":
        return s.articles.map((a) => a.base);
      case "testimonial":
        return s.testimonials.map((t) => t.base);
      case "video":
        return s.growth.videos;
      case "talk":
        return s.growth.talks;
      case "course":
        return s.growth.courses;
      case "lesson":
        return s.growth.lessons;
      case "award":
        return s.growth.awards;
      case "press":
        return s.growth.press;
      case "community":
        return s.growth.community;
    }
  }
  async setVisible(list: ListKind | "section", id: string, visible: boolean) {
    const it = this.items(list).find((x) => x.id === id);
    if (!it) return false;
    it.visible = visible;
    return true;
  }
  async reorder(list: ListKind | "section", ids: string[]) {
    const items = this.items(list);
    ids.forEach((id, i) => {
      const it = items.find((x) => x.id === id);
      if (it) it.sort = i;
    });
  }
}

export class MemorySettingRepo implements SettingRepository {
  constructor(private s: MemoryStore) {}
  async get<T>(key: string) {
    return (this.s.settings.has(key) ? clone(this.s.settings.get(key)) : null) as T | null;
  }
  async set(key: string, value: unknown) {
    this.s.settings.set(key, clone(value));
  }
  async all() {
    return Object.fromEntries(clone([...this.s.settings.entries()]));
  }
}

export class MemoryMediaRepo implements MediaRepository {
  constructor(private s: MemoryStore) {}
  async create(i: MediaInput) {
    const m: Media = { ...i, id: memId("med"), createdAt: new Date() };
    this.s.media.set(m.id, m);
    return { ...m };
  }
  async findById(id: string) {
    const m = this.s.media.get(id);
    return m ? { ...m } : null;
  }
  async findMany(ids: string[]) {
    return ids.flatMap((id) => (this.s.media.has(id) ? [{ ...this.s.media.get(id)! }] : []));
  }
  async list(q: { limit: number; offset: number }) {
    const all = [...this.s.media.values()].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    return { items: all.slice(q.offset, q.offset + q.limit), total: all.length, ...q };
  }
  async updateAlt(id: string, alt: string) {
    const m = this.s.media.get(id);
    if (m) m.alt = alt;
  }
  async remove(id: string) {
    const m = this.s.media.get(id);
    this.s.media.delete(id);
    return m ?? null;
  }
}

export class MemoryInboxRepo implements InboxRepository {
  constructor(private s: MemoryStore) {}
  async create(m: Omit<ContactMessage, "id" | "createdAt">) {
    const id = memId("msg");
    this.s.messages.push({ ...m, id, createdAt: new Date() });
    return id;
  }
  async list(q: { status?: ContactMessage["status"]; limit: number; offset: number }) {
    const all = this.s.messages.filter((m) => !q.status || m.status === q.status).reverse();
    return {
      items: clone(all.slice(q.offset, q.offset + q.limit)),
      total: all.length,
      limit: q.limit,
      offset: q.offset,
    };
  }
  async findById(id: string) {
    const m = this.s.messages.find((x) => x.id === id);
    return m ? clone(m) : null;
  }
  async setStatus(id: string, status: ContactMessage["status"]) {
    const m = this.s.messages.find((x) => x.id === id);
    if (!m) return false;
    m.status = status;
    return true;
  }
  async countByStatus(status: ContactMessage["status"]) {
    return this.s.messages.filter((m) => m.status === status).length;
  }
}

export class MemoryMfaRepo implements MfaRepository {
  constructor(private s: MemoryStore) {}
  async getTotp(userId: string) {
    const t = this.s.totp.get(userId);
    return t ? { ...t } : null;
  }
  async saveTotp(userId: string, secretSealed: string) {
    this.s.totp.set(userId, { secretSealed, confirmedAt: null });
  }
  async confirmTotp(userId: string, at: Date) {
    const t = this.s.totp.get(userId);
    if (t) t.confirmedAt = at;
  }
  async replaceBackupCodes(userId: string, hashes: string[]) {
    this.s.backup = this.s.backup.filter((b) => b.userId !== userId);
    for (const hash of hashes) this.s.backup.push({ id: memId("bk"), userId, hash, usedAt: null });
  }
  async unusedBackupCodes(userId: string) {
    return this.s.backup
      .filter((b) => b.userId === userId && !b.usedAt)
      .map(({ id, hash }) => ({ id, hash }));
  }
  async useBackupCode(id: string, at: Date) {
    const b = this.s.backup.find((x) => x.id === id && !x.usedAt);
    if (!b) return false;
    b.usedAt = at;
    return true;
  }
  async markSession(sessionId: string, method: "totp" | "passkey" | "backup_code", at: Date) {
    this.s.sessionMfa.set(sessionId, { method, verifiedAt: at });
  }
  async sessionFactor(sessionId: string) {
    const f = this.s.sessionMfa.get(sessionId);
    return f ? { ...f } : null;
  }
  async githubAccountId(userId: string) {
    return this.s.githubIds.get(userId) ?? null;
  }
  async listPasskeys(userId: string) {
    return clone(this.s.passkeys.filter((p) => p.userId === userId));
  }
  async findPasskey(credentialId: string) {
    const p = this.s.passkeys.find((x) => x.credentialId === credentialId);
    return p ? clone(p) : null;
  }
  async addPasskey(userId: string, p: PasskeyCredential & { id: string; name: string }) {
    if (this.s.passkeys.some((x) => x.credentialId === p.credentialId))
      throw new Error("UNIQUE constraint failed: mfa_passkey.credential_id");
    this.s.passkeys.push({ ...clone(p), userId, createdAt: new Date() });
  }
  async updatePasskeyCounter(id: string, counter: number) {
    const p = this.s.passkeys.find((x) => x.id === id);
    if (p) p.counter = counter;
  }
  async removePasskey(userId: string, id: string) {
    const before = this.s.passkeys.length;
    this.s.passkeys = this.s.passkeys.filter((p) => !(p.id === id && p.userId === userId));
    return this.s.passkeys.length < before;
  }
}

// ---- infra doubles ----
type Vis = { includeHidden?: boolean };
const shown = <T extends { visible: boolean }>(rows: T[], o: Vis) =>
  clone(o.includeHidden ? rows : rows.filter((r) => r.visible));
const byDateDesc = <T extends { date: string; sort: number }>(a: T, b: T) =>
  b.date.localeCompare(a.date) || a.sort - b.sort;

export class MemoryGrowthRepo implements GrowthReader {
  constructor(private s: MemoryStore) {}
  async videos(o: { locale?: Locale } & Vis): Promise<Video[]> {
    return shown(this.s.growth.videos, o)
      .filter((v) => !o.locale || v.locale === o.locale)
      .sort(
        (a, b) =>
          (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0) || a.sort - b.sort,
      );
  }
  async findVideos(ids: string[]): Promise<Video[]> {
    return clone(this.s.growth.videos.filter((v) => ids.includes(v.id)));
  }
  async talks(o: Vis): Promise<Talk[]> {
    return shown(this.s.growth.talks, o).sort(byDateDesc);
  }
  async courses(o: Vis): Promise<Course[]> {
    return shown(this.s.growth.courses, o).sort(bySort);
  }
  async courseBySlug(slug: string, o: Vis): Promise<Course | null> {
    return shown(this.s.growth.courses, o).find((c) => c.slug === slug) ?? null;
  }
  async lessons(courseId: string, o: Vis): Promise<Lesson[]> {
    return shown(this.s.growth.lessons, o)
      .filter((l) => l.courseId === courseId)
      .sort(bySort);
  }
  async awards(o: Vis): Promise<Award[]> {
    return shown(this.s.growth.awards, o).sort(byDateDesc);
  }
  async press(o: Vis): Promise<PressMention[]> {
    return shown(this.s.growth.press, o).sort(byDateDesc);
  }
  async community(o: Vis): Promise<CommunityRole[]> {
    return shown(this.s.growth.community, o).sort(
      (a, b) =>
        Number(a.end !== null) - Number(b.end !== null) ||
        b.start.localeCompare(a.start) ||
        a.sort - b.sort,
    );
  }
}

export class FixedClock implements Clock {
  constructor(public t: Date) {}
  now() {
    return new Date(this.t);
  }
  advance(ms: number) {
    this.t = new Date(this.t.getTime() + ms);
  }
}
export class RecordingCache implements CacheInvalidator {
  tags: string[] = [];
  async invalidate(...tags: string[]) {
    this.tags.push(...tags);
  }
}
export class MemoryAuditLog implements AuditLog {
  entries: AuditEntry[] = [];
  /** Pass a store to make entries readable through MemoryAuditReader. */
  constructor(private store?: MemoryStore) {}
  async record(e: AuditEntry) {
    this.entries.push(e);
    this.store?.audit.unshift({
      id: memId("audit"),
      at: new Date(),
      actorId: e.actorId,
      action: e.action,
      entity: e.entity,
      entityId: e.entityId ?? null,
      diff: e.diff ?? null,
    });
  }
}

export class MemoryAuditReader implements AuditReader {
  constructor(private s: MemoryStore) {}
  async list(q: { limit: number; offset: number; entity?: string }) {
    const all = this.s.audit.filter((a) => !q.entity || a.entity === q.entity);
    return {
      items: clone(all.slice(q.offset, q.offset + q.limit)),
      total: all.length,
      limit: q.limit,
      offset: q.offset,
    };
  }
}

type Entry = {
  base: Record<string, unknown> & { id: string; visible: boolean; sort: number };
  tr?: Tr<Record<string, unknown>>[] | undefined;
};

/** Generic in-memory CollectionRepository over the store's arrays. */
export class MemoryCollectionRepo implements CollectionRepository {
  constructor(private s: MemoryStore) {}

  private access(kind: CollectionKind): {
    all: () => Entry[];
    add: (e: Entry) => void;
    del: (id: string) => boolean;
  } {
    const s = this.s;
    const flat = <T extends { id: string; visible: boolean; sort: number }>(
      get: () => T[],
      set: (v: T[]) => void,
    ) => ({
      all: () => get().map((b) => ({ base: b as unknown as Entry["base"] })),
      add: (e: Entry) => get().push(e.base as unknown as T),
      del: (id: string) => {
        const before = get().length;
        set(get().filter((x) => x.id !== id));
        return get().length < before;
      },
    });
    const g = s.growth;
    switch (kind) {
      case "social_link":
        return flat(
          () => s.socials,
          (v) => (s.socials = v),
        );
      case "skill":
        return flat(
          () => s.skills,
          (v) => (s.skills = v),
        );
      case "video":
        return flat(
          () => g.videos,
          (v) => (g.videos = v),
        );
      case "talk":
        return flat(
          () => g.talks,
          (v) => (g.talks = v),
        );
      case "course":
        return flat(
          () => g.courses,
          (v) => (g.courses = v),
        );
      case "lesson":
        return flat(
          () => g.lessons,
          (v) => (g.lessons = v),
        );
      case "award":
        return flat(
          () => g.awards,
          (v) => (g.awards = v),
        );
      case "press":
        return flat(
          () => g.press,
          (v) => (g.press = v),
        );
      case "community":
        return flat(
          () => g.community,
          (v) => (g.community = v),
        );
      case "skill_group":
        return {
          all: () =>
            s.groups.map((x) => ({ base: x as unknown as Entry["base"], tr: x.tr as Entry["tr"] })),
          add: (e) => s.groups.push({ ...(e.base as object), tr: e.tr ?? [] } as never),
          del: (id) => {
            const n = s.groups.length;
            s.groups = s.groups.filter((x) => x.id !== id);
            s.skills = s.skills.filter((k) => k.groupId !== id);
            return s.groups.length < n;
          },
        };
      case "education":
      case "testimonial": {
        const arr = () =>
          (kind === "education" ? s.education : s.testimonials) as unknown as Entry[];
        return {
          all: arr,
          add: (e) => arr().push(e),
          del: (id) => {
            const list = arr();
            const i = list.findIndex((x) => x.base.id === id);
            if (i < 0) return false;
            list.splice(i, 1);
            return true;
          },
        };
      }
    }
  }

  private row(kind: CollectionKind, e: Entry, locale: Locale): CollectionRow {
    const { tr: _t, ...base } = e.base as Record<string, unknown>;
    if (!COLLECTION_TEXT[kind]) return clone(base) as CollectionRow;
    const p = pickForAdmin(e.tr ?? [], locale);
    if (!p) return clone({ ...base, locale, fallback: true }) as CollectionRow;
    const { locale: l, visible: _v, ...text } = p.row;
    return clone({ ...base, ...text, locale: l, fallback: p.fallback }) as CollectionRow;
  }

  private split(kind: CollectionKind, data: Record<string, unknown>) {
    const keys = COLLECTION_TEXT[kind];
    if (!keys)
      return {
        base: { ...data },
        text: null as Record<string, unknown> | null,
        locale: "en" as Locale,
      };
    const base: Record<string, unknown> = {};
    const text: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data))
      if (k !== "locale") (keys.includes(k) ? text : base)[k] = v;
    return { base, text, locale: data.locale as Locale };
  }

  async list(kind: CollectionKind, o: { locale: Locale; parentId?: string | null }) {
    const pk = COLLECTION_PARENT[kind]?.key;
    return this.access(kind)
      .all()
      .filter((e) => !pk || !o.parentId || e.base[pk] === o.parentId)
      .sort((a, b) => a.base.sort - b.base.sort)
      .map((e) => this.row(kind, e, o.locale));
  }

  async get(kind: CollectionKind, id: string, locale: Locale) {
    const e = this.access(kind)
      .all()
      .find((x) => x.base.id === id);
    return e ? this.row(kind, e, locale) : null;
  }

  async create(kind: CollectionKind, data: Record<string, unknown>) {
    const { base, text, locale } = this.split(kind, data);
    const pk = COLLECTION_PARENT[kind]?.key;
    const siblings = this.access(kind)
      .all()
      .filter((e) => !pk || e.base[pk] === base[pk]);
    const sort = Math.max(-1, ...siblings.map((e) => e.base.sort)) + 1;
    const id = memId(kind);
    const entry: Entry = {
      base: { ...(base as object), id, sort, visible: base.visible !== false },
    };
    if (text) entry.tr = [{ ...text, locale, visible: true }];
    this.access(kind).add(clone(entry));
    return id;
  }

  async update(kind: CollectionKind, id: string, data: Record<string, unknown>) {
    const e = this.access(kind)
      .all()
      .find((x) => x.base.id === id);
    if (!e) return false;
    const { base, text, locale } = this.split(kind, data);
    Object.assign(e.base, clone(base));
    if (text && e.tr) {
      const t = e.tr.find((x) => x.locale === locale);
      if (t) Object.assign(t, clone(text));
      else e.tr.push({ ...clone(text), locale, visible: true });
    }
    return true;
  }

  async remove(kind: CollectionKind, id: string) {
    return this.access(kind).del(id);
  }
}
export class MemoryStorage implements StorageProvider {
  objects = new Map<string, { bytes: number; mime: string; body: Uint8Array }>();
  async put(key: string, body: Blob | Uint8Array, meta: { mime: string }) {
    const bytes = body instanceof Uint8Array ? body : new Uint8Array(await body.arrayBuffer());
    this.objects.set(key, { bytes: bytes.byteLength, mime: meta.mime, body: bytes });
    return { key, url: `https://blob.test/${key}`, bytes: bytes.byteLength };
  }
  async remove(key: string) {
    this.objects.delete(key);
  }
  async read(key: string) {
    const o = this.objects.get(key);
    return o ? { body: o.body, mime: o.mime } : null;
  }
}

/** Treats the bytes as UTF-8 text: enough for tests of the résumé check. */
export const textPdf: PdfText = { extract: async (b) => new TextDecoder().decode(b) };
export class MemoryEmail implements EmailProvider {
  sent: EmailMessage[] = [];
  async send(m: EmailMessage) {
    this.sent.push(m);
  }
}
export class MemoryRateLimiter implements RateLimiter {
  private hits = new Map<string, { count: number; windowEnd: number }>();
  constructor(private clock: Clock) {}
  async consume(key: string, max: number, windowMs: number) {
    const now = this.clock.now().getTime();
    const h = this.hits.get(key);
    if (!h || h.windowEnd <= now) {
      this.hits.set(key, { count: 1, windowEnd: now + windowMs });
      return true;
    }
    h.count += 1;
    return h.count <= max;
  }
  async reset(key: string) {
    this.hits.delete(key);
  }
}
/** Reversible fakes: fine for tests, never for production. */
export const fakeBox: SecretBox = {
  seal: (p) => `sealed:${p}`,
  open: (s) => s.replace(/^sealed:/, ""),
};
export const fakeHasher: Hasher = {
  hash: async (v) => `h:${v}`,
  verify: async (v, h) => h === `h:${v}`,
  digest: (v, salt) => `d:${salt}:${v}`.slice(0, 64),
};
/** Accepts "123456" as the only valid code. */
export const fakeOtp: Otp = {
  generateSecret: () => "SECRET",
  verify: (_s, code) => code === "123456",
  keyUri: (s, a, i) => `otpauth://totp/${i}:${a}?secret=${s}&issuer=${i}`,
};
/**
 * WebAuthn without a browser. A registration response is
 * `{ challenge, credentialId }`; an authentication response is
 * `{ challenge, credentialId, counter }`. Each verifies only when it echoes
 * the expected challenge, and the counter must grow.
 */
export const fakeWebAuthn: WebAuthn = {
  async registrationOptions(o) {
    const challenge = `reg-${o.userId}-${o.exclude.length}`;
    return { challenge, options: { challenge, exclude: o.exclude.map((e) => e.credentialId) } };
  },
  async verifyRegistration({ response, challenge }) {
    const r = response as { challenge?: string; credentialId?: string };
    if (r.challenge !== challenge || !r.credentialId) return null;
    return { credentialId: r.credentialId, publicKey: "pk", counter: 0, transports: ["internal"] };
  },
  async authenticationOptions(o) {
    const challenge = `auth-${o.allow.length}`;
    return { challenge, options: { challenge, allow: o.allow.map((a) => a.credentialId) } };
  },
  responseCredentialId(response) {
    const id = (response as { credentialId?: unknown } | null)?.credentialId;
    return typeof id === "string" ? id : null;
  },
  async verifyAuthentication({ response, challenge, credential }) {
    const r = response as { challenge?: string; counter?: number };
    if (r.challenge !== challenge || (r.counter ?? 0) <= credential.counter) return null;
    return { newCounter: r.counter ?? 0 };
  },
};
export class MemoryEventSink implements EventSink {
  events: TrackedEvent[] = [];
  async record(e: TrackedEvent) {
    this.events.push(e);
  }
}

export class MemoryIntegrationTokenRepo implements IntegrationTokenRepository {
  rows: IntegrationTokenRow[] = [];
  constructor(private clock: Clock) {}
  async list() {
    return this.rows.map((r) => ({ ...r }));
  }
  async byProvider(provider: "vercel" | "netlify") {
    const r = this.rows.find((x) => x.provider === provider);
    return r ? { ...r } : null;
  }
  async save(row: Omit<IntegrationTokenRow, "createdAt" | "lastUsedAt">) {
    this.rows = this.rows.filter((x) => x.provider !== row.provider);
    this.rows.push({ ...row, createdAt: this.clock.now(), lastUsedAt: null });
  }
  async touch(id: string, at: Date) {
    const r = this.rows.find((x) => x.id === id);
    if (r) r.lastUsedAt = at;
  }
  async remove(id: string) {
    this.rows = this.rows.filter((x) => x.id !== id);
  }
}

/** Counts events per day and path, like the Drizzle store does with SQL. */
export class MemoryAnalyticsStore implements AnalyticsStore {
  daily = new Map<string, { views: number; visitors: number; reads: number }>();
  constructor(private sink: MemoryEventSink) {}
  async rollup(day: string) {
    for (const k of [...this.daily.keys()]) if (k.startsWith(`${day}|`)) this.daily.delete(k);
    const byPath = new Map<string, TrackedEvent[]>();
    for (const e of this.sink.events) {
      if (e.at.toISOString().slice(0, 10) !== day) continue;
      byPath.set(e.path, [...(byPath.get(e.path) ?? []), e]);
    }
    for (const [path, list] of byPath)
      this.daily.set(`${day}|${path}`, {
        views: list.filter((e) => e.type === "pageview").length,
        visitors: new Set(list.map((e) => e.visitorHash)).size,
        reads: list.filter((e) => e.type === "read").length,
      });
    return byPath.size;
  }
  async prune(before: Date) {
    const n = this.sink.events.length;
    this.sink.events = this.sink.events.filter((e) => e.at >= before);
    return n - this.sink.events.length;
  }
  async activity(r: Range) {
    const out = { pageview: 0, read: 0, contact_submit: 0, resume_download: 0, outbound: 0 };
    for (const e of this.sink.events) if (e.at >= r.from && e.at <= r.to) out[e.type]++;
    return out;
  }
}

/** A deploy provider that answers from a table, for service tests. */
export function fakeDeployProviders(opts: { valid?: string } = {}): DeployProviderFactory {
  return (id, token) => ({
    id,
    async check() {
      if (opts.valid && token !== opts.valid) throw new DomainError("VALIDATION", "Token refused");
    },
    async findByRepo(fullName) {
      return fullName ? { provider: id, projectId: `${id}-site` } : null;
    },
    async latest() {
      return {
        url: `https://${id}.example.com`,
        state: "ready",
        deployedAt: new Date("2026-12-01"),
      };
    },
  });
}
export const fakeImages: ImageFetcher = {
  fetch: async (url) =>
    url.startsWith("https://raw.githubusercontent.com/")
      ? { body: new Uint8Array([1, 2, 3]), mime: "image/png" }
      : null,
};
