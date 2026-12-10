export * from "./contract";
export * from "./fixture";
export * from "./memory";
import type { PortfolioDeps } from "../client";
import { systemClock } from "../ports/infra";
import type { Fixture } from "./fixture";
import { fixture } from "./fixture";
import {
  fakeBox,
  fakeHasher,
  fakeOtp,
  fakeWebAuthn,
  FixedClock,
  memId,
  MemoryArticleRepo,
  MemoryAuditLog,
  MemoryAuditReader,
  MemoryCollectionRepo,
  MemoryEmail,
  MemoryEventSink,
  MemoryFlagRepo,
  MemoryGrowthRepo,
  MemoryInboxRepo,
  MemoryMediaRepo,
  MemoryMfaRepo,
  MemoryProfileRepo,
  MemoryProjectRepo,
  MemoryRateLimiter,
  MemorySectionRepo,
  MemorySettingRepo,
  MemoryStorage,
  MemoryAnalyticsStore,
  MemoryIntegrationTokenRepo,
  fakeDeployProviders,
  fakeImages,
  MemoryStore,
  textPdf,
  RecordingCache,
} from "./memory";

export function memoryRepos(
  f: Fixture = fixture,
  s: MemoryStore = MemoryStore.from(f),
): PortfolioDeps["repos"] {
  const sections = new MemorySectionRepo(s);
  return {
    profile: new MemoryProfileRepo(s),
    projects: new MemoryProjectRepo(s),
    articles: new MemoryArticleRepo(s),
    flags: new MemoryFlagRepo(s),
    sections,
    ordering: sections,
    settings: new MemorySettingRepo(s),
    media: new MemoryMediaRepo(s),
    inbox: new MemoryInboxRepo(s),
    mfa: new MemoryMfaRepo(s),
    growth: new MemoryGrowthRepo(s),
    collections: new MemoryCollectionRepo(s),
    auditLog: new MemoryAuditReader(s),
    integrationTokens: new MemoryIntegrationTokenRepo(systemClock),
  };
}

/** A full in-memory SDK wiring, with handles on the doubles for assertions. */
export function memoryDeps(opts: { now?: Date; fixture?: Fixture } = {}) {
  const store = MemoryStore.from(opts.fixture ?? fixture);
  const clock = opts.now ? new FixedClock(opts.now) : new FixedClock(systemClock.now());
  const doubles = {
    clock,
    cache: new RecordingCache(),
    store,
    audit: new MemoryAuditLog(store),
    storage: new MemoryStorage(),
    email: new MemoryEmail(),
    limiter: new MemoryRateLimiter(clock),
    events: new MemoryEventSink(),
  };
  const tokens = new MemoryIntegrationTokenRepo(clock);
  const analyticsStore = new MemoryAnalyticsStore(doubles.events);
  let n = 0;
  const deps: PortfolioDeps = {
    repos: { ...memoryRepos(opts.fixture, store), integrationTokens: tokens },
    ...doubles,
    hasher: fakeHasher,
    box: fakeBox,
    otp: fakeOtp,
    webauthn: fakeWebAuthn,
    pdf: textPdf,
    analytics: [],
    analyticsStore,
    deployProviders: fakeDeployProviders(),
    imageFetcher: fakeImages,
    repoProvider: {
      listRepos: async () => [],
      getRepo: async () => "not-modified",
    },
    newId: () => memId("obj"),
    randomCode: () => `${String(++n).padStart(5, "0")}-aaaaa`,
    ownerEmail: "owner@example.com",
    analyticsSecret: "test-secret",
  };
  return { deps, tokens, analyticsStore, ...doubles };
}
