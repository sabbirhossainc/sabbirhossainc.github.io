import { beforeEach, describe, expect, it } from "vitest";
import { createPortfolioClient } from "../client";
import { mintOwner } from "../domain/owner";
import { fakeDeployProviders, FIXTURE_NOW, memoryDeps } from "../testing";

const owner = mintOwner("usr_owner");
const DAY = 86_400_000;
let env: ReturnType<typeof memoryDeps>;
let sdk: ReturnType<typeof createPortfolioClient>;

beforeEach(() => {
  env = memoryDeps({ now: FIXTURE_NOW });
  sdk = createPortfolioClient(env.deps);
});

describe("integration tokens", () => {
  it("stores a sealed token, shows only the last four and the expiry", async () => {
    const v = await sdk.admin(owner).integrations.add({
      provider: "vercel",
      token: "vcl_secret_token_1234",
      expiresAt: new Date(FIXTURE_NOW.getTime() + 10 * DAY),
    });
    expect(v).toMatchObject({
      provider: "vercel",
      last4: "1234",
      daysLeft: 10,
      expiringSoon: true,
    });
    expect(JSON.stringify(v)).not.toContain("secret");
    expect(env.tokens.rows[0]?.tokenEnc).toBe(env.deps.box.seal("vcl_secret_token_1234"));
    expect(env.tokens.rows[0]).not.toHaveProperty("token");
    expect((await sdk.admin(owner).integrations.list()).map((t) => t.provider)).toEqual(["vercel"]);
  });

  it("tests the token first and stores nothing when it is refused", async () => {
    env.deps.deployProviders = fakeDeployProviders({ valid: "good-token-9999" });
    await expect(
      sdk.admin(owner).integrations.add({ provider: "netlify", token: "bad-token-0000" }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    expect(env.tokens.rows).toHaveLength(0);
  });

  it("refuses an expiry in the past and audits adds without the token", async () => {
    await expect(
      sdk.admin(owner).integrations.add({
        provider: "vercel",
        token: "vcl_secret_token_1234",
        expiresAt: new Date(FIXTURE_NOW.getTime() - DAY),
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await sdk.admin(owner).integrations.add({ provider: "vercel", token: "vcl_secret_token_1234" });
    const entry = env.store.audit.find((a) => a.action === "integration.add");
    expect(JSON.stringify(entry)).not.toContain("secret_token");
  });

  it("replaces the old token and removes on request", async () => {
    const api = sdk.admin(owner).integrations;
    await api.add({ provider: "netlify", token: "first-token-1111" });
    await api.add({ provider: "netlify", token: "second-token-2222" });
    expect((await api.list()).map((t) => t.last4)).toEqual(["2222"]);
    await api.remove("netlify");
    expect(await api.list()).toEqual([]);
  });
});

describe("deploy status", () => {
  it("does nothing without a token, then records state with one", async () => {
    expect(await sdk.admin(owner).deploy.refresh("prj_cx")).toBeNull();
    await sdk.admin(owner).integrations.add({ provider: "netlify", token: "first-token-1111" });
    expect(await sdk.admin(owner).deploy.refresh("prj_cx")).toBe("ready");
    const p = (await sdk.admin(owner).projects.list("en")).find((x) => x.id === "prj_cx")!;
    expect(p).toMatchObject({ deployState: "ready", deployProjectId: "netlify-site" });
  });

  it("skips an expired token", async () => {
    await sdk.admin(owner).integrations.add({
      provider: "netlify",
      token: "first-token-1111",
      expiresAt: new Date(FIXTURE_NOW.getTime() + DAY),
    });
    env.clock.advance(2 * DAY);
    expect(await sdk.admin(owner).deploy.refresh("prj_cx")).toBeNull();
  });
});

describe("analytics maintenance", () => {
  const ev = (daysAgo: number, type: "pageview" | "read", visitor: string) => ({
    at: new Date(FIXTURE_NOW.getTime() - daysAgo * DAY),
    type,
    path: "/blog",
    locale: "en" as const,
    refHost: null,
    country: null,
    device: null,
    browser: null,
    visitorHash: visitor,
    sessionHash: visitor,
  });

  it("rolls up yesterday, prunes beyond 90 days, and is safe to repeat", async () => {
    env.events.events.push(
      ev(1, "pageview", "a"),
      ev(1, "pageview", "b"),
      ev(1, "read", "a"),
      ev(120, "pageview", "c"),
    );
    const first = await sdk.system.analyticsMaintenance();
    expect(first.pruned).toBe(1);
    const key = `${first.days[0]}|/blog`;
    expect(env.analyticsStore.daily.get(key)).toEqual({ views: 2, visitors: 2, reads: 1 });
    await sdk.system.analyticsMaintenance();
    expect(env.analyticsStore.daily.get(key)).toEqual({ views: 2, visitors: 2, reads: 1 });
  });
});

describe("image import", () => {
  it("copies only images the fetcher accepts into media as github_import", async () => {
    const id = await sdk
      .admin(owner)
      .imports.importImage("https://raw.githubusercontent.com/o/r/main/shot.png", "Screenshot");
    expect(env.storage.objects.size).toBe(1);
    expect(id).toBeTruthy();
    await expect(
      sdk.admin(owner).imports.importImage("https://evil.example/x.png", "x"),
    ).rejects.toMatchObject({ code: "VALIDATION" });
  });
});
