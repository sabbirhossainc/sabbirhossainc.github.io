import {
  DomainError,
  type ImageFetcher,
  type RepoDetail,
  type RepoProvider,
  type RepoSummary,
} from "@portfolio/portfolio-sdk";
import { type Fetch, getJson } from "./http";

const API = "https://api.github.com";
const HEADERS = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "portfolio-sdk",
};

interface GhRepo {
  id: number;
  full_name: string;
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  updated_at: string;
  created_at: string;
  private: boolean;
  homepage: string | null;
  html_url: string;
  topics?: string[];
  default_branch: string;
  fork: boolean;
  archived: boolean;
}

const auth = (token: string | null): Record<string, string> =>
  token ? { Authorization: `Bearer ${token}` } : {};

const summary = (r: GhRepo): RepoSummary => ({
  id: r.id,
  fullName: r.full_name,
  name: r.name,
  description: r.description,
  language: r.language,
  stars: r.stargazers_count,
  updatedAt: new Date(r.updated_at),
  private: r.private,
});

/** Image URLs in a README, absolute. Relative paths resolve against the raw host. */
export function readmeImages(md: string, fullName: string, branch: string): string[] {
  // One pass, so images keep the README's order.
  const found = [
    ...md.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)|<img[^>]+src=["']([^"']+)["']/gi),
  ].map((m) => (m[1] ?? m[2])!);
  const base = `https://raw.githubusercontent.com/${fullName}/${branch}/`;
  const abs = found.flatMap((u) => {
    try {
      return [new URL(u.replace(/^\.\//, ""), base).toString()];
    } catch {
      return [];
    }
  });
  // Badges are not screenshots.
  return [...new Set(abs)].filter((u) => !/shields\.io|badge|\.svg(\?|$)/i.test(u)).slice(0, 12);
}

/**
 * GitHub through the owner's OAuth token (default scopes: public repos only,
 * D39). Without a token it falls back to the unauthenticated API for the
 * owner's public repos. Conditional requests keep syncs cheap: a 304 doesn't
 * count against the rate limit.
 */
export class GitHubRepoProvider implements RepoProvider {
  constructor(
    private ownerLogin: string,
    private f: Fetch = fetch,
  ) {}

  async listRepos(token: string | null, page: number) {
    const url = token
      ? `${API}/user/repos?affiliation=owner&visibility=public&sort=updated&per_page=100&page=${page}`
      : `${API}/users/${encodeURIComponent(this.ownerLogin)}/repos?sort=updated&per_page=100&page=${page}`;
    const { data } = await getJson<GhRepo[]>(this.f, url, {
      what: "GitHub",
      headers: { ...HEADERS, ...auth(token) },
    });
    return (data ?? []).filter((r) => !r.private && !r.fork && !r.archived).map(summary);
  }

  async getRepo(token: string | null, fullName: string, etag?: string | null) {
    if (!/^[\w.-]+\/[\w.-]+$/.test(fullName))
      throw new DomainError("VALIDATION", "That is not a repo name (owner/name)");
    const headers = { ...HEADERS, ...auth(token) };
    const repoRes = await getJson<GhRepo>(this.f, `${API}/repos/${fullName}`, {
      what: "GitHub",
      headers: etag ? { ...headers, "If-None-Match": etag } : headers,
    });
    if (repoRes.status === 304) return "not-modified" as const;
    const r = repoRes.data!;
    if (r.private && !token) throw new DomainError("VALIDATION", "That repo is private");

    const [langs, readme, pkg] = await Promise.all([
      getJson<Record<string, number>>(this.f, `${API}/repos/${fullName}/languages`, {
        what: "GitHub",
        headers,
      }),
      this.text(`${API}/repos/${fullName}/readme`, headers),
      this.text(`${API}/repos/${fullName}/contents/package.json`, headers),
    ]);
    const detail: RepoDetail = {
      ...summary(r),
      homepage: r.homepage || null,
      htmlUrl: r.html_url,
      topics: r.topics ?? [],
      languages: langs.data ?? {},
      readmeMd: readme,
      dependencies: dependencies(pkg),
      images: [
        ...(readme ? readmeImages(readme, fullName, r.default_branch) : []),
        `https://opengraph.githubassets.com/1/${fullName}`,
      ],
      createdAt: new Date(r.created_at),
    };
    return { repo: detail, etag: repoRes.headers.get("etag") };
  }

  /** Raw file text, or null when the file doesn't exist. */
  private async text(url: string, headers: Record<string, string>) {
    try {
      const res = await this.f(url, {
        headers: { ...headers, Accept: "application/vnd.github.raw+json" },
        signal: AbortSignal.timeout(10_000),
      });
      return res.ok ? await res.text() : null;
    } catch {
      return null;
    }
  }
}

function dependencies(pkgJson: string | null): string[] {
  if (!pkgJson) return [];
  try {
    const p = JSON.parse(pkgJson) as Record<string, Record<string, string> | undefined>;
    return Object.keys({ ...p.dependencies, ...p.devDependencies }).slice(0, 60);
  } catch {
    return [];
  }
}

const IMAGE_HOSTS = new Set([
  "raw.githubusercontent.com",
  "opengraph.githubassets.com",
  "user-images.githubusercontent.com",
  "repository-images.githubusercontent.com",
  "private-user-images.githubusercontent.com",
  "objects.githubusercontent.com",
  "github.com",
]);
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);
const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Image import for the review form. Only GitHub's own hosts, https only,
 * redirects followed by hand and re-checked, 5 MB and image types only (SSRF
 * control from the threat model). Anything else returns null.
 */
export class GitHubImageFetcher implements ImageFetcher {
  constructor(private f: Fetch = fetch) {}

  private allowed(u: URL) {
    if (u.protocol !== "https:" || !IMAGE_HOSTS.has(u.hostname)) return false;
    // github.com itself only serves user attachments.
    return u.hostname !== "github.com" || u.pathname.startsWith("/user-attachments/");
  }

  async fetch(raw: string) {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      return null;
    }
    for (let hop = 0; hop < 4; hop++) {
      if (!this.allowed(url)) return null;
      let res: Response;
      try {
        res = await this.f(url, { redirect: "manual", signal: AbortSignal.timeout(10_000) });
      } catch {
        return null;
      }
      if (res.status >= 300 && res.status < 400) {
        const next = res.headers.get("location");
        if (!next) return null;
        url = new URL(next, url);
        continue;
      }
      if (!res.ok) return null;
      const mime = (res.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
      if (!IMAGE_TYPES.has(mime)) return null;
      const declared = Number(res.headers.get("content-length") ?? 0);
      if (declared > MAX_BYTES) return null;
      const body = new Uint8Array(await res.arrayBuffer());
      return body.byteLength > 0 && body.byteLength <= MAX_BYTES ? { body, mime } : null;
    }
    return null;
  }
}
