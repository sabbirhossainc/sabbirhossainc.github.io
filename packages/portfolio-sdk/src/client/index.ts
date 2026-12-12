import type { CollectionKind } from "../domain/collections";
import type { Locale } from "../domain/locale";
import type { Owner } from "../domain/owner";
import type {
  AnalyticsProvider,
  AnalyticsStore,
  AuditLog,
  CacheInvalidator,
  Clock,
  DeployProviderFactory,
  EmailProvider,
  EventSink,
  Hasher,
  ImageFetcher,
  Otp,
  PdfText,
  RateLimiter,
  RepoProvider,
  SecretBox,
  StorageProvider,
  WebAuthn,
} from "../ports/infra";
import type {
  ArticleReader,
  ArticleWriter,
  AuditReader,
  CollectionRepository,
  FlagRepository,
  GrowthReader,
  InboxRepository,
  IntegrationTokenRepository,
  ListOrdering,
  MediaRepository,
  MfaRepository,
  ProfileReader,
  ProfileWriter,
  ProjectReader,
  ProjectWriter,
  SectionRepository,
  SettingRepository,
} from "../ports/repositories";
import { AnalyticsService } from "../services/analytics";
import { ArticleService } from "../services/article";
import { CollectionService } from "../services/collection";
import { FlagService } from "../services/flag";
import { GrowthService } from "../services/growth";
import { InboxService } from "../services/inbox";
import { DeployService, IntegrationService } from "../services/integration";
import { MediaService } from "../services/media";
import { MfaService } from "../services/mfa";
import { ProfileService } from "../services/profile";
import { ProjectService } from "../services/project";
import { ProjectImportService } from "../services/project-import";
import { ResumeService } from "../services/resume";
import { SearchService } from "../services/search";
import { SectionService } from "../services/section";
import { SettingsService } from "../services/settings";
import type { Shared } from "../services/shared";

/** Everything the SDK needs, wired once in the app's composition root. */
export interface PortfolioDeps {
  repos: {
    profile: ProfileReader & ProfileWriter;
    projects: ProjectReader & ProjectWriter;
    articles: ArticleReader & ArticleWriter;
    flags: FlagRepository;
    sections: SectionRepository;
    ordering: ListOrdering;
    settings: SettingRepository;
    media: MediaRepository;
    inbox: InboxRepository;
    mfa: MfaRepository;
    growth: GrowthReader;
    collections: CollectionRepository;
    auditLog: AuditReader;
    integrationTokens: IntegrationTokenRepository;
  };
  cache: CacheInvalidator;
  audit: AuditLog;
  clock: Clock;
  storage: StorageProvider;
  email: EmailProvider;
  limiter: RateLimiter;
  hasher: Hasher;
  box: SecretBox;
  otp: Otp;
  webauthn: WebAuthn;
  events: EventSink;
  analytics: AnalyticsProvider[];
  analyticsStore: AnalyticsStore;
  deployProviders: DeployProviderFactory;
  repoProvider: RepoProvider;
  imageFetcher: ImageFetcher;
  pdf: PdfText;
  newId: () => string;
  randomCode: () => string;
  ownerEmail: string;
  analyticsSecret: string;
}

export function createServices(deps: PortfolioDeps) {
  const shared: Shared = { cache: deps.cache, audit: deps.audit, clock: deps.clock };
  const r = deps.repos;
  const profile = new ProfileService({ ...shared, reader: r.profile, writer: r.profile });
  const projects = new ProjectService({ ...shared, reader: r.projects, writer: r.projects });
  const articles = new ArticleService({ ...shared, reader: r.articles, writer: r.articles });
  const settings = new SettingsService({ ...shared, settings: r.settings });
  const media = new MediaService({
    ...shared,
    media: r.media,
    storage: deps.storage,
    newId: deps.newId,
  });
  const integrations = new IntegrationService({
    ...shared,
    tokens: r.integrationTokens,
    box: deps.box,
    deploy: deps.deployProviders,
  });
  return {
    profile,
    projects,
    articles,
    integrations,
    deploy: new DeployService({ ...shared, integrations, reader: r.projects, writer: r.projects }),
    flags: new FlagService({ ...shared, flags: r.flags }),
    sections: new SectionService({ ...shared, sections: r.sections, ordering: r.ordering }),
    settings,
    media,
    resume: new ResumeService({ media, settings, pdf: deps.pdf }),
    inbox: new InboxService({
      ...shared,
      inbox: r.inbox,
      email: deps.email,
      limiter: deps.limiter,
      ownerEmail: deps.ownerEmail,
    }),
    search: new SearchService({ projects, articles }),
    growth: new GrowthService({ growth: r.growth }),
    collections: new CollectionService({ ...shared, store: r.collections }),
    auditLog: r.auditLog,
    auditWriter: deps.audit,
    analytics: new AnalyticsService({
      clock: deps.clock,
      sink: deps.events,
      store: deps.analyticsStore,
      hasher: deps.hasher,
      secret: deps.analyticsSecret,
      providers: deps.analytics,
    }),
    imports: new ProjectImportService({
      ...shared,
      repos: deps.repoProvider,
      reader: r.projects,
      writer: r.projects,
      images: deps.imageFetcher,
      media,
    }),
    mfa: new MfaService({
      clock: deps.clock,
      audit: deps.audit,
      mfa: r.mfa,
      otp: deps.otp,
      box: deps.box,
      hasher: deps.hasher,
      limiter: deps.limiter,
      randomCode: deps.randomCode,
      webauthn: deps.webauthn,
      newId: deps.newId,
    }),
  };
}
export type Services = ReturnType<typeof createServices>;

/**
 * The facade. `public` exposes readers and the two public writes (contact,
 * analytics). `admin(owner)` exposes writers with the owner bound; an Owner
 * can only come from requireOwner(). `system` is for signed cron routes.
 */
export function createPortfolioClient(deps: PortfolioDeps | (() => PortfolioDeps)) {
  let services: Services | undefined;
  const s = () => (services ??= createServices(typeof deps === "function" ? deps() : deps));

  const publicApi = {
    profile: {
      get: (l: Parameters<Services["profile"]["profile"]>[0]) => s().profile.profile(l),
      socialLinks: () => s().profile.socialLinks(),
      experience: (l: Parameters<Services["profile"]["experience"]>[0]) =>
        s().profile.experience(l),
      education: (l: Parameters<Services["profile"]["education"]>[0]) => s().profile.education(l),
      skills: (l: Parameters<Services["profile"]["skills"]>[0]) => s().profile.skills(l),
    },
    projects: {
      list: (...a: Parameters<Services["projects"]["list"]>) => s().projects.list(...a),
      featured: (...a: Parameters<Services["projects"]["featured"]>) => s().projects.featured(...a),
      bySlug: (...a: Parameters<Services["projects"]["bySlug"]>) => s().projects.bySlug(...a),
    },
    articles: {
      list: (...a: Parameters<Services["articles"]["list"]>) => s().articles.list(...a),
      bySlug: (...a: Parameters<Services["articles"]["bySlug"]>) => s().articles.bySlug(...a),
    },
    flags: {
      all: () => s().flags.all(),
      state: (key: string) => s().flags.state(key),
    },
    sections: { list: (page: string) => s().sections.list(page) },
    settings: {
      get: <K extends Parameters<Services["settings"]["get"]>[0]>(k: K) => s().settings.get(k),
    },
    media: { byIds: (ids: string[]) => s().media.byIds(ids) },
    /** The current résumé file and the media row behind it, for its public path. */
    resume: async () => {
      const r = await s().settings.get("resume");
      if (!r?.mediaId) return null;
      const file = await s().media.read(r.mediaId);
      return file ? { version: r.version, updatedOn: r.updatedOn, ...file } : null;
    },
    search: (...a: Parameters<Services["search"]["search"]>) => s().search.search(...a),
    growth: {
      videos: (locale?: "en" | "bn") => s().growth.videos(locale),
      videosByIds: (ids: string[]) => s().growth.videosByIds(ids),
      talks: () => s().growth.talks(),
      courses: () => s().growth.courses(),
      course: (slug: string) => s().growth.course(slug),
      lesson: (course: string, lesson: string) => s().growth.lesson(course, lesson),
      awards: () => s().growth.awards(),
      press: () => s().growth.press(),
      community: () => s().growth.community(),
    },
    inbox: { submit: (...a: Parameters<Services["inbox"]["submit"]>) => s().inbox.submit(...a) },
    analytics: {
      track: (...a: Parameters<Services["analytics"]["track"]>) => s().analytics.track(...a),
    },
  };

  const admin = (owner: Owner) => {
    const x = s();
    return {
      profile: {
        save: (raw: unknown) => x.profile.saveProfile(owner, raw),
        setAvatar: (mediaId: string | null) => x.profile.setAvatar(owner, mediaId),
        experience: (l: "en" | "bn") => x.profile.experience(l, true),
        education: (l: "en" | "bn") => x.profile.education(l, true),
        skills: (l: "en" | "bn") => x.profile.skills(l, true),
        createExperience: (raw: unknown) => x.profile.createExperience(owner, raw),
        updateExperience: (id: string, raw: unknown) => x.profile.updateExperience(owner, id, raw),
        removeExperience: (id: string) => x.profile.removeExperience(owner, id),
      },
      projects: {
        list: (l: "en" | "bn") => x.projects.listAll(l),
        get: (id: string, l: "en" | "bn") => x.projects.byId(id, l),
        create: (raw: unknown) => x.projects.create(owner, raw),
        update: (id: string, raw: unknown) => x.projects.update(owner, id, raw),
        setFeatured: (id: string, rank: number | null) => x.projects.setFeatured(owner, id, rank),
        unlockField: (id: string, field: string) => x.projects.unlockField(owner, id, field),
        setCover: (id: string, mediaId: string | null) => x.projects.setCover(owner, id, mediaId),
        remove: (id: string) => x.projects.remove(owner, id),
      },
      imports: {
        listRepos: (token: string | null, page?: number) => x.imports.listRepos(owner, token, page),
        preview: (token: string | null, fullName: string) =>
          x.imports.preview(owner, token, fullName),
        importImage: (url: string, alt: string) => x.imports.importImage(owner, url, alt),
        sync: (token: string | null, id: string) => x.imports.sync(owner, token, id),
        syncAll: (token: string | null) => x.imports.syncAll(owner, token),
      },
      articles: {
        list: (l: "en" | "bn") => x.articles.listAll(l),
        get: (id: string, l: "en" | "bn") => x.articles.byId(id, l),
        create: (raw: unknown) => x.articles.create(owner, raw),
        update: (id: string, raw: unknown) => x.articles.update(owner, id, raw),
        unpublish: (id: string, l: "en" | "bn") => x.articles.unpublish(owner, id, l),
        remove: (id: string) => x.articles.remove(owner, id),
      },
      flags: {
        list: () => x.flags.listAll(),
        set: (raw: unknown) => x.flags.set(owner, raw),
      },
      sections: {
        list: (page: string) => x.sections.listAll(page),
        setVisible: (raw: unknown) => x.sections.setVisible(owner, raw),
        reorder: (raw: unknown) => x.sections.reorder(owner, raw),
      },
      settings: {
        get: x.settings.get.bind(x.settings),
        set: (key: Parameters<Services["settings"]["set"]>[1], value: unknown) =>
          x.settings.set(owner, key, value),
      },
      media: {
        list: (q?: { limit?: number; offset?: number }) => x.media.list(q),
        upload: (file: Parameters<Services["media"]["upload"]>[1]) => x.media.upload(owner, file),
        updateAlt: (id: string, alt: string) => x.media.updateAlt(owner, id, alt),
        remove: (id: string) => x.media.remove(owner, id),
      },
      inbox: {
        list: (q?: Parameters<Services["inbox"]["list"]>[0]) => x.inbox.list(q),
        unreadCount: () => x.inbox.unreadCount(),
        setStatus: (raw: unknown) => x.inbox.setStatus(owner, raw),
      },
      resume: {
        upload: (file: Parameters<Services["resume"]["upload"]>[1]) => x.resume.upload(owner, file),
      },
      collections: {
        list: (kind: CollectionKind, l: Locale, parentId?: string | null) =>
          x.collections.list(kind, l, parentId),
        get: (kind: CollectionKind, id: string, l: Locale) => x.collections.get(kind, id, l),
        create: (kind: CollectionKind, raw: unknown) => x.collections.create(owner, kind, raw),
        update: (kind: CollectionKind, id: string, raw: unknown) =>
          x.collections.update(owner, kind, id, raw),
        remove: (kind: CollectionKind, id: string) => x.collections.remove(owner, kind, id),
      },
      audit: {
        list: (q: { limit?: number; offset?: number; entity?: string } = {}) =>
          x.auditLog.list({
            limit: Math.min(q.limit ?? 50, 200),
            offset: q.offset ?? 0,
            ...(q.entity ? { entity: q.entity } : {}),
          }),
        /** For changes made outside the SDK, such as revoking a session in Better Auth. */
        record: (action: string, entity: string, entityId: string) =>
          x.auditWriter.record({ actorId: owner.id, action, entity, entityId }),
      },
      analytics: {
        sources: () => x.analytics.sources(),
        dashboard: (
          source: "own" | "umami",
          r: Parameters<Services["analytics"]["dashboard"]>[2],
        ) => x.analytics.dashboard(owner, source, r),
        activity: (r: Parameters<Services["analytics"]["activity"]>[1]) =>
          x.analytics.activity(owner, r),
      },
      integrations: {
        list: () => x.integrations.list(),
        add: (raw: unknown) => x.integrations.add(owner, raw),
        remove: (provider: "vercel" | "netlify") => x.integrations.remove(owner, provider),
      },
      deploy: {
        refresh: (projectId: string) => x.deploy.refresh(owner, projectId),
        refreshAll: () => x.deploy.refreshAll(owner),
      },
    };
  };

  return {
    public: publicApi,
    admin,
    /** Signed cron routes only. */
    system: {
      publishDue: () => s().articles.publishDue(),
      syncAll: (token: string | null) => s().imports.syncAll(null, token),
      refreshDeploys: () => s().deploy.refreshAll(null),
      analyticsMaintenance: () => s().analytics.maintenance(),
    },
    /** For requireOwner() and the MFA screens; not for pages. */
    internal: { mfa: () => s().mfa },
  };
}
export type PortfolioClient = ReturnType<typeof createPortfolioClient>;
export type PublicApi = PortfolioClient["public"];
export type AdminApi = ReturnType<PortfolioClient["admin"]>;
