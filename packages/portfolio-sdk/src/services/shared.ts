import type { Owner } from "../domain/owner";
import type { AuditLog, CacheInvalidator, Clock } from "../ports/infra";

export interface Shared {
  cache: CacheInvalidator;
  audit: AuditLog;
  clock: Clock;
}

/** Cache tags. Public readers tag with these; every write invalidates them. */
export const Tags = {
  site: "site",
  profile: "profile",
  experience: "experience",
  education: "education",
  skills: "skills",
  socials: "socials",
  projects: "projects",
  project: (slug: string) => `project:${slug}`,
  articles: "articles",
  article: (slug: string) => `article:${slug}`,
  flags: "flags",
  sections: "sections",
  settings: "settings",
  media: "media",
  talks: "talks",
  videos: "videos",
  courses: "courses",
  course: (slug: string) => `course:${slug}`,
  recognition: "recognition",
  community: "community",
} as const;

/** Records the audit entry, then invalidates; the order keeps the log complete. */
export async function afterWrite(
  d: Shared,
  actor: Owner | null,
  action: string,
  entity: string,
  entityId: string | null,
  tags: string[],
  diff?: unknown,
): Promise<void> {
  await d.audit.record({ actorId: actor?.id ?? null, action, entity, entityId, diff });
  await d.cache.invalidate(...tags);
}
