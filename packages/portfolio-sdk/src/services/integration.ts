import { DomainError, notFound } from "../domain/errors";
import type { Owner } from "../domain/owner";
import type { DeployProviderFactory, SecretBox } from "../ports/infra";
import type {
  IntegrationTokenRepository,
  IntegrationTokenRow,
  ProjectReader,
  ProjectWriter,
} from "../ports/repositories";
import { IntegrationTokenInput } from "../schemas";
import { afterWrite, type Shared, Tags } from "./shared";

/** What the admin sees: the last four characters and the expiry, never the token. */
export interface IntegrationTokenView {
  provider: "vercel" | "netlify";
  last4: string;
  scopeNote: string;
  expiresAt: Date | null;
  lastUsedAt: Date | null;
  /** Days left, or null without an expiry. Negative once expired. */
  daysLeft: number | null;
  /** True within 14 days of expiry (D40). */
  expiringSoon: boolean;
}

const DAY = 86_400_000;

/**
 * Vercel and Netlify tokens (D40). Saved only after one read call proves
 * they work; stored sealed with the secret box; shown by last four and expiry.
 */
export class IntegrationService {
  constructor(
    private d: Shared & {
      tokens: IntegrationTokenRepository;
      box: SecretBox;
      deploy: DeployProviderFactory;
    },
  ) {}

  private view(r: IntegrationTokenRow): IntegrationTokenView {
    const daysLeft = r.expiresAt
      ? Math.floor((r.expiresAt.getTime() - this.d.clock.now().getTime()) / DAY)
      : null;
    return {
      provider: r.provider,
      last4: r.last4,
      scopeNote: r.scopeNote,
      expiresAt: r.expiresAt,
      lastUsedAt: r.lastUsedAt,
      daysLeft,
      expiringSoon: daysLeft !== null && daysLeft <= 14,
    };
  }

  async list(): Promise<IntegrationTokenView[]> {
    return (await this.d.tokens.list()).map((r) => this.view(r));
  }

  async add(owner: Owner, raw: unknown): Promise<IntegrationTokenView> {
    const v = IntegrationTokenInput.parse(raw);
    if (v.expiresAt && v.expiresAt.getTime() <= this.d.clock.now().getTime())
      throw new DomainError("VALIDATION", "That expiry date has already passed");
    // The test call comes first, so a wrong token is never stored.
    await this.d.deploy(v.provider, v.token).check();
    const row = {
      id: `tok_${v.provider}`,
      provider: v.provider,
      tokenEnc: this.d.box.seal(v.token),
      last4: v.token.slice(-4),
      scopeNote: v.scopeNote,
      expiresAt: v.expiresAt,
    };
    await this.d.tokens.save(row);
    await afterWrite(this.d, owner, "integration.add", "integration_token", row.id, [], {
      provider: v.provider,
      last4: row.last4,
    });
    const saved = await this.d.tokens.byProvider(v.provider);
    return this.view(saved!);
  }

  async remove(owner: Owner, provider: "vercel" | "netlify"): Promise<void> {
    const row = await this.d.tokens.byProvider(provider);
    if (!row) throw notFound("Token");
    await this.d.tokens.remove(row.id);
    await afterWrite(this.d, owner, "integration.remove", "integration_token", row.id, [], {
      provider,
    });
  }

  /** A ready provider for stored token, or null when none is saved or it has expired. */
  async provider(provider: "vercel" | "netlify") {
    const row = await this.d.tokens.byProvider(provider);
    if (!row) return null;
    if (row.expiresAt && row.expiresAt.getTime() <= this.d.clock.now().getTime()) return null;
    await this.d.tokens.touch(row.id, this.d.clock.now());
    return this.d.deploy(provider, this.d.box.open(row.tokenEnc));
  }
}

/**
 * Deploy status per project: matches the repo to a Vercel project or Netlify
 * site once, then asks for the latest production deploy (GET only).
 */
export class DeployService {
  constructor(
    private d: Shared & {
      integrations: IntegrationService;
      reader: ProjectReader;
      writer: ProjectWriter;
    },
  ) {}

  /** Refreshes one project. Returns the state, or null when nothing can be checked. */
  async refresh(owner: Owner | null, projectId: string): Promise<string | null> {
    const p = await this.d.reader.findById(projectId, { locale: "en", includeHidden: true });
    if (!p) throw notFound("Project");
    if (p.deployProvider === "none") return null;
    const provider = await this.d.integrations.provider(p.deployProvider);
    if (!provider) return null;
    let projectKey = await this.deployProjectId(projectId);
    if (!projectKey) {
      if (!p.sourceRepo) return null;
      const found = await provider.findByRepo(p.sourceRepo);
      if (!found) return null;
      projectKey = found.projectId;
    }
    const info = await provider.latest({ provider: provider.id, projectId: projectKey });
    await this.d.writer.updateBase(projectId, {
      deployProjectId: projectKey,
      deployUrl: info.url,
      deployState: info.state,
      lastDeployedAt: info.deployedAt,
    });
    await afterWrite(
      this.d,
      owner,
      "project.deploy",
      "project",
      projectId,
      [Tags.projects, Tags.project(p.slug)],
      { state: info.state },
    );
    return info.state;
  }

  private async deployProjectId(id: string) {
    const base = await this.d.reader.findById(id, { locale: "en", includeHidden: true });
    return base?.deployProjectId ?? null;
  }

  async refreshAll(owner: Owner | null): Promise<Record<string, string | null | "error">> {
    const all = await this.d.reader.list({ locale: "en", includeHidden: true });
    const out: Record<string, string | null | "error"> = {};
    for (const p of all.filter((x) => x.deployProvider !== "none")) {
      try {
        out[p.slug] = await this.refresh(owner, p.id);
      } catch {
        out[p.slug] = "error";
      }
    }
    return out;
  }
}
