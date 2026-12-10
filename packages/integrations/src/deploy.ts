import type {
  DeployInfo,
  DeployProvider,
  DeployProviderFactory,
  DeployTarget,
} from "@portfolio/portfolio-sdk";
import { type Fetch, getJson } from "./http";

/**
 * Deploy status from Vercel and Netlify. Neither documents read-only tokens,
 * so these adapters only ever send GET requests, from the server (D40).
 */
export class VercelDeployProvider implements DeployProvider {
  readonly id = "vercel" as const;
  constructor(
    private token: string,
    private f: Fetch = fetch,
  ) {}
  private get(path: string) {
    return getJson<Record<string, any>>(this.f, `https://api.vercel.com${path}`, {
      what: "Vercel",
      headers: { Authorization: `Bearer ${this.token}` },
    });
  }
  async check() {
    await this.get("/v10/projects?limit=1");
  }
  async findByRepo(fullName: string): Promise<DeployTarget | null> {
    const { data } = await this.get(
      `/v10/projects?limit=1&repoUrl=${encodeURIComponent(`https://github.com/${fullName}`)}`,
    );
    const p = (data as any)?.projects?.[0] ?? (Array.isArray(data) ? data[0] : null);
    return p?.id ? { provider: "vercel", projectId: p.id } : null;
  }
  async latest(target: DeployTarget): Promise<DeployInfo> {
    const { data } = await this.get(
      `/v7/deployments?projectId=${encodeURIComponent(target.projectId)}&target=production&limit=1`,
    );
    const d = (data as any)?.deployments?.[0];
    if (!d) return { url: null, state: "none", deployedAt: null };
    return {
      url: d.url ? `https://${d.url}` : null,
      state: String(d.readyState ?? d.state ?? "unknown").toLowerCase(),
      deployedAt: new Date(d.ready ?? d.created ?? d.createdAt ?? 0),
    };
  }
}

export class NetlifyDeployProvider implements DeployProvider {
  readonly id = "netlify" as const;
  constructor(
    private token: string,
    private f: Fetch = fetch,
  ) {}
  private get(path: string) {
    return getJson<any>(this.f, `https://api.netlify.com/api/v1${path}`, {
      what: "Netlify",
      headers: { Authorization: `Bearer ${this.token}` },
    });
  }
  async check() {
    await this.get("/sites?per_page=1");
  }
  async findByRepo(fullName: string): Promise<DeployTarget | null> {
    const { data } = await this.get("/sites?per_page=100&filter=all");
    const want = `github.com/${fullName}`.toLowerCase();
    const site = (data as any[])?.find((s) =>
      String(s.build_settings?.repo_url ?? "")
        .toLowerCase()
        .replace(/\.git$/, "")
        .endsWith(want),
    );
    return site?.id ? { provider: "netlify", projectId: site.id } : null;
  }
  async latest(target: DeployTarget): Promise<DeployInfo> {
    const { data } = await this.get(
      `/sites/${encodeURIComponent(target.projectId)}/deploys?per_page=1`,
    );
    const d = (data as any[])?.[0];
    if (!d) return { url: null, state: "none", deployedAt: null };
    return {
      url: d.ssl_url ?? d.url ?? null,
      state: String(d.state ?? "unknown"),
      deployedAt: d.published_at || d.created_at ? new Date(d.published_at ?? d.created_at) : null,
    };
  }
}

export const deployProviders =
  (f: Fetch = fetch): DeployProviderFactory =>
  (id, token) =>
    id === "vercel" ? new VercelDeployProvider(token, f) : new NetlifyDeployProvider(token, f);
