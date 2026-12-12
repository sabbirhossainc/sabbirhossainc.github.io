/**
 * Repository ports: small, role-based interfaces. Readers and writers are
 * separate so sdk.public only ever receives readers (interface segregation).
 * Every adapter (Drizzle, in-memory, a future Postgres) passes one shared
 * contract suite in ../testing/contract.ts.
 */
import type {
  Article,
  ArticleSummary,
  ContactMessage,
  Education,
  Experience,
  Flag,
  FlagState,
  ListKind,
  ListQuery,
  Media,
  MessageStatus,
  Page,
  Profile,
  Project,
  ProjectBase,
  ProjectText,
  PublishStatus,
  ReadOpts,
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
import type { CollectionKind, CollectionRow } from "../domain/collections";
import type { Locale, Localized } from "../domain/locale";
import type { ExperienceInput, MediaInput, ProfileInput } from "../schemas";
import type { PasskeyCredential } from "./infra";

export interface ProfileReader {
  get(opts: ReadOpts): Promise<Localized<Profile> | null>;
  socialLinks(opts: { includeHidden?: boolean }): Promise<SocialLink[]>;
  experience(opts: ReadOpts): Promise<Localized<Experience>[]>;
  education(opts: ReadOpts): Promise<Localized<Education>[]>;
  skills(opts: ReadOpts): Promise<Localized<SkillGroup>[]>;
}
export interface ProfileWriter {
  saveProfile(input: ProfileInput): Promise<void>;
  /** Sets or clears the profile photo (a media id). */
  setAvatar(mediaId: string | null): Promise<void>;
  createExperience(input: ExperienceInput): Promise<string>;
  updateExperience(id: string, input: ExperienceInput): Promise<void>;
  removeExperience(id: string): Promise<void>;
}

export type NewProject = Omit<
  ProjectBase,
  "id" | "lastSyncedAt" | "readmeEtag" | "repoId" | "sort"
> & { repoId?: number | null; sort?: number };

export interface ProjectReader {
  list(opts: ReadOpts): Promise<Localized<Project>[]>;
  /** Featured projects in rank order (1–5), visible only. */
  featured(locale: Locale): Promise<Localized<Project>[]>;
  findBySlug(slug: string, opts: ReadOpts): Promise<Localized<Project> | null>;
  findById(id: string, opts: ReadOpts): Promise<Localized<Project> | null>;
  findBySourceRepo(fullName: string): Promise<ProjectBase | null>;
  slugExists(slug: string, exceptId?: string): Promise<boolean>;
}
export interface ProjectWriter {
  create(base: NewProject, locale: Locale, text: ProjectText): Promise<string>;
  updateBase(id: string, patch: Partial<Omit<ProjectBase, "id">>): Promise<void>;
  upsertText(id: string, locale: Locale, text: ProjectText): Promise<void>;
  /** Clears the rank from whichever project held it, then sets it here. */
  setFeaturedRank(id: string, rank: number | null): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface ArticleText {
  title: string;
  excerpt: string;
  bodyMd: string;
  status: PublishStatus;
  publishedAt: Date | null;
  readingMin: number;
  visible: boolean;
}
export interface NewArticle {
  slug: string;
  source: "own" | "external";
  publisher: string | null;
  externalUrl: string | null;
  coverId: string | null;
}

export interface ArticleReader {
  /** Published, visible, not in the future; newest first. */
  listPublished(
    locale: Locale,
    q: ListQuery & { now: Date },
  ): Promise<Page<Localized<ArticleSummary>>>;
  findPublishedBySlug(slug: string, locale: Locale, now: Date): Promise<Localized<Article> | null>;
  findById(id: string, opts: ReadOpts): Promise<Localized<Article> | null>;
  listAll(opts: ReadOpts): Promise<Localized<ArticleSummary>[]>;
  slugExists(slug: string, exceptId?: string): Promise<boolean>;
  /** Scheduled translations whose time has come. */
  dueScheduled(now: Date): Promise<{ id: string; locale: Locale; slug: string }[]>;
}
export interface ArticleWriter {
  create(base: NewArticle, locale: Locale, text: ArticleText, tags: string[]): Promise<string>;
  updateBase(id: string, patch: Partial<NewArticle>): Promise<void>;
  upsertText(id: string, locale: Locale, text: ArticleText): Promise<void>;
  setTags(id: string, tags: string[]): Promise<void>;
  setStatus(
    id: string,
    locale: Locale,
    status: PublishStatus,
    publishedAt: Date | null,
  ): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface FlagRepository {
  list(): Promise<Flag[]>;
  get(key: string): Promise<Flag | null>;
  set(key: string, state: FlagState, note: string): Promise<void>;
}

export interface SectionRepository {
  list(page: string, opts: { includeHidden?: boolean }): Promise<Section[]>;
}

/** The generic eye toggle and drag handle behind every admin list. */
export interface ListOrdering {
  setVisible(list: ListKind | "section", id: string, visible: boolean): Promise<boolean>;
  /** Writes sort = index for every id, in one transaction. */
  reorder(list: ListKind | "section", ids: string[]): Promise<void>;
}

export interface SettingRepository {
  get<T = unknown>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
  all(): Promise<Record<string, unknown>>;
}

export interface MediaRepository {
  create(input: MediaInput): Promise<Media>;
  findById(id: string): Promise<Media | null>;
  findMany(ids: string[]): Promise<Media[]>;
  list(q: { limit: number; offset: number }): Promise<Page<Media>>;
  updateAlt(id: string, alt: string): Promise<void>;
  remove(id: string): Promise<Media | null>;
}

export interface InboxRepository {
  create(
    msg: Omit<ContactMessage, "id" | "createdAt" | "status"> & { status: MessageStatus },
  ): Promise<string>;
  list(q: { status?: MessageStatus; limit: number; offset: number }): Promise<Page<ContactMessage>>;
  findById(id: string): Promise<ContactMessage | null>;
  setStatus(id: string, status: MessageStatus): Promise<boolean>;
  countByStatus(status: MessageStatus): Promise<number>;
}

export interface MfaRecord {
  secretSealed: string;
  confirmedAt: Date | null;
}
export interface MfaRepository {
  getTotp(userId: string): Promise<MfaRecord | null>;
  saveTotp(userId: string, secretSealed: string): Promise<void>;
  confirmTotp(userId: string, at: Date): Promise<void>;
  replaceBackupCodes(userId: string, hashes: string[]): Promise<void>;
  unusedBackupCodes(userId: string): Promise<{ id: string; hash: string }[]>;
  useBackupCode(id: string, at: Date): Promise<boolean>;
  markSession(
    sessionId: string,
    method: "totp" | "passkey" | "backup_code",
    at: Date,
  ): Promise<void>;
  sessionFactor(sessionId: string): Promise<{ method: string; verifiedAt: Date } | null>;
  githubAccountId(userId: string): Promise<string | null>;
  /** Oldest first. */
  listPasskeys(userId: string): Promise<PasskeyRecord[]>;
  findPasskey(credentialId: string): Promise<PasskeyRecord | null>;
  addPasskey(userId: string, p: PasskeyCredential & { id: string; name: string }): Promise<void>;
  updatePasskeyCounter(id: string, counter: number): Promise<void>;
  /** False when the passkey isn't this user's. */
  removePasskey(userId: string, id: string): Promise<boolean>;
}
export interface PasskeyRecord extends PasskeyCredential {
  id: string;
  userId: string;
  name: string;
  createdAt: Date;
}

/**
 * Growth pages (talks, videos, courses, recognition, community). Public reads
 * return visible rows only; ordering is documented per method.
 */
export interface GrowthReader {
  /** Newest first; `locale` narrows to one language's videos. */
  videos(o: { locale?: Locale; includeHidden?: boolean }): Promise<Video[]>;
  findVideos(ids: string[]): Promise<Video[]>;
  /** Newest date first. */
  talks(o: { includeHidden?: boolean }): Promise<Talk[]>;
  /** By sort. */
  courses(o: { includeHidden?: boolean }): Promise<Course[]>;
  courseBySlug(slug: string, o: { includeHidden?: boolean }): Promise<Course | null>;
  /** One course's lessons by sort. */
  lessons(courseId: string, o: { includeHidden?: boolean }): Promise<Lesson[]>;
  /** Newest date first. */
  awards(o: { includeHidden?: boolean }): Promise<Award[]>;
  /** Newest date first. */
  press(o: { includeHidden?: boolean }): Promise<PressMention[]>;
  /** Current roles first, then newest start. */
  community(o: { includeHidden?: boolean }): Promise<CommunityRole[]>;
}

/**
 * Generic store behind the admin's table-and-form screens. `data` is already
 * parsed by the kind's schema; translated kinds carry `locale` and only that
 * language's text is written. Rows come back flattened, hidden ones included,
 * ordered by sort (children of one parent when `parentId` is given).
 */
export interface CollectionRepository {
  list(
    kind: CollectionKind,
    o: { locale: Locale; parentId?: string | null },
  ): Promise<CollectionRow[]>;
  get(kind: CollectionKind, id: string, locale: Locale): Promise<CollectionRow | null>;
  /** Appends at the end of its list (or its parent's list). */
  create(kind: CollectionKind, data: Record<string, unknown>): Promise<string>;
  /** False when the row doesn't exist. */
  update(kind: CollectionKind, id: string, data: Record<string, unknown>): Promise<boolean>;
  remove(kind: CollectionKind, id: string): Promise<boolean>;
}

export interface AuditRecord {
  id: string;
  at: Date;
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  diff: unknown;
}
export interface AuditReader {
  list(q: { limit: number; offset: number; entity?: string }): Promise<Page<AuditRecord>>;
}

/** A stored Vercel or Netlify token. The sealed token never leaves the service. */
export interface IntegrationTokenRow {
  id: string;
  provider: "vercel" | "netlify";
  tokenEnc: string;
  last4: string;
  scopeNote: string;
  expiresAt: Date | null;
  lastUsedAt: Date | null;
  createdAt: Date;
}
export interface IntegrationTokenRepository {
  list(): Promise<IntegrationTokenRow[]>;
  byProvider(provider: "vercel" | "netlify"): Promise<IntegrationTokenRow | null>;
  /** One token per provider: saving replaces the old one. */
  save(row: Omit<IntegrationTokenRow, "createdAt" | "lastUsedAt">): Promise<void>;
  touch(id: string, at: Date): Promise<void>;
  remove(id: string): Promise<void>;
}
