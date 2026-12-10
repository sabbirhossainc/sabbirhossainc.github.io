/**
 * Drizzle (SQLite / libSQL) adapters for the SDK ports. Every one passes the
 * SDK's shared repository contract suite (repositories.test.ts).
 */
import type { PortfolioDeps } from "@portfolio/portfolio-sdk";
import type { Db } from "../client";
import { DrizzleArticleRepo } from "./article";
import { DrizzleIntegrationTokenRepo } from "./analytics";
import { DrizzleAuditReader, DrizzleCollectionRepo } from "./collection";
import { DrizzleGrowthRepo } from "./growth";
import {
  DrizzleFlagRepo,
  DrizzleInboxRepo,
  DrizzleMediaRepo,
  DrizzleMfaRepo,
  DrizzleSectionRepo,
  DrizzleSettingRepo,
} from "./ops";
import { DrizzleProfileRepo } from "./profile";
import { DrizzleProjectRepo } from "./project";

export * from "./analytics";
export { DrizzleArticleRepo } from "./article";
export { DrizzleAuditReader, DrizzleCollectionRepo } from "./collection";
export { DrizzleGrowthRepo } from "./growth";
export * from "./ops";
export { DrizzleProfileRepo } from "./profile";
export { DrizzleProjectRepo } from "./project";

export function drizzleRepos(db: Db): PortfolioDeps["repos"] {
  const sections = new DrizzleSectionRepo(db);
  return {
    profile: new DrizzleProfileRepo(db),
    projects: new DrizzleProjectRepo(db),
    articles: new DrizzleArticleRepo(db),
    flags: new DrizzleFlagRepo(db),
    sections,
    ordering: sections,
    settings: new DrizzleSettingRepo(db),
    media: new DrizzleMediaRepo(db),
    inbox: new DrizzleInboxRepo(db),
    mfa: new DrizzleMfaRepo(db),
    growth: new DrizzleGrowthRepo(db),
    collections: new DrizzleCollectionRepo(db),
    auditLog: new DrizzleAuditReader(db),
    integrationTokens: new DrizzleIntegrationTokenRepo(db),
  };
}
