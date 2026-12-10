import { DomainError, notFound } from "../domain/errors";
import type { Owner } from "../domain/owner";
import type { ImageFetcher, RepoDetail, RepoProvider, RepoSummary } from "../ports/infra";
import type { ProjectReader, ProjectWriter } from "../ports/repositories";
import type { ProjectInput } from "../schemas";
import type { MediaService } from "./media";
import { afterWrite, type Shared, Tags } from "./shared";

export interface RepoListItem extends RepoSummary {
  imported: boolean;
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "project";

const titleOf = (name: string) =>
  name
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join(" ");

/** Pre-fills the review form from a repo. Nothing is saved here. */
export function draftFromRepo(repo: RepoDetail): ProjectInput {
  return {
    locale: "en",
    slug: slugify(repo.name),
    title: titleOf(repo.name),
    summary: (repo.description ?? "").slice(0, 300),
    bodyMd: repo.readmeMd ?? "",
    note: "",
    year: repo.createdAt.getUTCFullYear(),
    liveUrl: repo.homepage || null,
    sourceUrl: repo.private ? null : repo.htmlUrl,
    repoPrivate: repo.private,
    origin: "github",
    sourceRepo: repo.fullName,
    featuredRank: null,
    status: "published",
    deployProvider: repo.homepage?.includes("netlify.app")
      ? "netlify"
      : repo.homepage?.includes("vercel.app")
        ? "vercel"
        : "none",
    visible: true,
  };
}

/**
 * GitHub import and sync (D41). Uses the owner's OAuth token with default
 * scopes (public repos only). A sync overwrites only fields the owner hasn't
 * edited (locked_fields) and uses ETags to spare the rate limit.
 */
export class ProjectImportService {
  constructor(
    private d: Shared & {
      repos: RepoProvider;
      reader: ProjectReader;
      writer: ProjectWriter;
      images: ImageFetcher;
      media: MediaService;
    },
  ) {}

  async listRepos(_owner: Owner, token: string | null, page = 1): Promise<RepoListItem[]> {
    const repos = await this.d.repos.listRepos(token, page);
    return Promise.all(
      repos.map(async (r) => ({
        ...r,
        imported: !!(await this.d.reader.findBySourceRepo(r.fullName)),
      })),
    );
  }

  /** The pre-filled form, plus candidate cover images the owner can pick from. */
  async preview(
    _owner: Owner,
    token: string | null,
    fullName: string,
  ): Promise<{ draft: ProjectInput; images: string[]; stack: string[] }> {
    const res = await this.d.repos.getRepo(token, fullName);
    if (res === "not-modified") throw new DomainError("CONFLICT", "Unexpected cache answer");
    const { repo } = res;
    return {
      draft: draftFromRepo(repo),
      images: repo.images,
      stack: [...new Set([...Object.keys(repo.languages), ...repo.topics, ...repo.dependencies])],
    };
  }

  /** Copies a chosen image into media storage; never hot-linked (D41). Returns the media id. */
  async importImage(owner: Owner, url: string, alt: string): Promise<string> {
    const img = await this.d.images.fetch(url);
    if (!img) throw new DomainError("VALIDATION", "That image can't be imported");
    const name = new URL(url).pathname.split("/").pop() || "cover";
    const m = await this.d.media.upload(
      owner,
      { name, mime: img.mime, body: img.body, alt },
      "github_import",
    );
    return m.id;
  }

  /** Syncs one project. Returns what changed, or "not-modified". */
  async sync(
    owner: Owner | null,
    token: string | null,
    projectId: string,
  ): Promise<string[] | "not-modified"> {
    const cur = await this.d.reader.findById(projectId, { locale: "en", includeHidden: true });
    if (!cur) throw notFound("Project");
    if (!cur.sourceRepo) throw new DomainError("VALIDATION", "This project has no repo to sync");
    const res = await this.d.repos.getRepo(token, cur.sourceRepo, cur.readmeEtag);
    const now = this.d.clock.now();
    if (res === "not-modified") {
      await this.d.writer.updateBase(projectId, { lastSyncedAt: now });
      return "not-modified";
    }
    const { repo, etag } = res;
    const locked = new Set(cur.lockedFields);
    const changed: string[] = [];
    const patch: Parameters<ProjectWriter["updateBase"]>[1] = {
      repoId: repo.id,
      stars: repo.stars,
      languages: repo.languages,
      readmeMd: repo.readmeMd,
      readmeEtag: etag,
      homepageUrl: repo.homepage,
      lastSyncedAt: now,
    };
    if (!locked.has("topics") && repo.topics.join() !== cur.topics.join()) {
      patch.topics = repo.topics;
      changed.push("topics");
    }
    if (!locked.has("liveUrl") && repo.homepage && repo.homepage !== cur.liveUrl) {
      patch.liveUrl = repo.homepage;
      changed.push("liveUrl");
    }
    await this.d.writer.updateBase(projectId, patch);

    if (
      !cur.fallback &&
      !locked.has("summary") &&
      repo.description &&
      repo.description !== cur.summary
    ) {
      await this.d.writer.upsertText(projectId, "en", {
        title: cur.title,
        summary: repo.description.slice(0, 300),
        bodyMd: cur.bodyMd,
        note: cur.note,
        visible: true,
      });
      changed.push("summary");
    }
    await afterWrite(
      this.d,
      owner,
      "project.sync",
      "project",
      projectId,
      [Tags.projects, Tags.project(cur.slug)],
      { changed },
    );
    return changed;
  }

  async syncAll(
    owner: Owner | null,
    token: string | null,
  ): Promise<Record<string, string[] | "not-modified" | "error">> {
    const all = await this.d.reader.list({ locale: "en", includeHidden: true });
    const out: Record<string, string[] | "not-modified" | "error"> = {};
    for (const p of all.filter((x) => x.syncEnabled && x.sourceRepo)) {
      try {
        out[p.slug] = await this.sync(owner, token, p.id);
      } catch {
        out[p.slug] = "error";
      }
    }
    return out;
  }
}
