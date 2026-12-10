import { describe, expect, it } from "vitest";
import { deployProviders, NetlifyDeployProvider, VercelDeployProvider } from "./deploy";
import { GitHubImageFetcher, GitHubRepoProvider, readmeImages } from "./github";
import { UmamiAnalytics } from "./umami";

type Call = { url: string; init?: RequestInit | undefined };
/** A scripted fetch: answers by URL substring and records every call. */
function stub(routes: Record<string, () => Response>) {
  const calls: Call[] = [];
  const f = (async (input: URL | string, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    const key = Object.keys(routes).find((k) => url.includes(k));
    if (!key) return new Response("not found", { status: 404 });
    return routes[key]!();
  }) as typeof fetch;
  return { f, calls };
}
const json = (v: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(v), { headers: { "content-type": "application/json" }, ...init });

const REPO = {
  id: 7,
  full_name: "sabbirhossainc/photo-booth",
  name: "photo-booth",
  description: "Photo sharing",
  language: "TypeScript",
  stargazers_count: 3,
  updated_at: "2026-12-01T00:00:00Z",
  created_at: "2025-03-01T00:00:00Z",
  private: false,
  homepage: "https://photobooth-hub.netlify.app",
  html_url: "https://github.com/sabbirhossainc/photo-booth",
  topics: ["react"],
  default_branch: "main",
  fork: false,
  archived: false,
};

describe("GitHubRepoProvider", () => {
  it("lists only public, non-fork, non-archived repos with the owner's token", async () => {
    const { f, calls } = stub({
      "/user/repos": () =>
        json([REPO, { ...REPO, id: 8, fork: true }, { ...REPO, id: 9, archived: true }]),
    });
    const list = await new GitHubRepoProvider("sabbirhossainc", f).listRepos("tok", 1);
    expect(list.map((r) => r.id)).toEqual([7]);
    expect((calls[0]!.init!.headers as Record<string, string>).Authorization).toBe("Bearer tok");
    expect(calls.every((c) => (c.init?.method ?? "GET") === "GET")).toBe(true);
  });

  it("falls back to the public user endpoint without a token", async () => {
    const { f, calls } = stub({ "/users/sabbirhossainc/repos": () => json([REPO]) });
    await new GitHubRepoProvider("sabbirhossainc", f).listRepos(null, 1);
    expect(calls[0]!.url).toContain("/users/sabbirhossainc/repos");
    expect((calls[0]!.init!.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("reads a repo with README images, dependencies and the etag; 304 means not-modified", async () => {
    const readme = "# PB\n![shot](docs/shot.png)\n![b](https://img.shields.io/x.svg)";
    const { f, calls } = stub({
      "/readme": () => new Response(readme),
      "/contents/package.json": () => new Response('{"dependencies":{"react":"19"}}'),
      "/languages": () => json({ TypeScript: 900 }),
      "/repos/sabbirhossainc/photo-booth": () => json(REPO, { headers: { etag: 'W/"abc"' } }),
    });
    const gh = new GitHubRepoProvider("sabbirhossainc", f);
    const res = await gh.getRepo("tok", "sabbirhossainc/photo-booth");
    if (res === "not-modified") throw new Error("unexpected");
    expect(res.etag).toBe('W/"abc"');
    expect(res.repo).toMatchObject({
      homepage: "https://photobooth-hub.netlify.app",
      languages: { TypeScript: 900 },
      dependencies: ["react"],
      topics: ["react"],
    });
    expect(res.repo.images).toEqual([
      "https://raw.githubusercontent.com/sabbirhossainc/photo-booth/main/docs/shot.png",
      "https://opengraph.githubassets.com/1/sabbirhossainc/photo-booth",
    ]);
    expect(calls.length).toBe(4);

    const again = stub({ "/repos/": () => new Response(null, { status: 304 }) });
    const r2 = await new GitHubRepoProvider("x", again.f).getRepo("t", "a/b", 'W/"abc"');
    expect(r2).toBe("not-modified");
    expect((again.calls[0]!.init!.headers as Record<string, string>)["If-None-Match"]).toBe(
      'W/"abc"',
    );
    expect(again.calls).toHaveLength(1);
  });

  it("refuses repo names that aren't owner/name before any request", async () => {
    const { f, calls } = stub({});
    await expect(
      new GitHubRepoProvider("x", f).getRepo("t", "../../etc/passwd"),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    expect(calls).toHaveLength(0);
  });

  it("maps a rate-limit 403 and a bad-token 401 to different errors", async () => {
    const limited = stub({
      "/user/repos": () =>
        new Response("", { status: 403, headers: { "x-ratelimit-remaining": "0" } }),
    });
    await expect(new GitHubRepoProvider("x", limited.f).listRepos("t", 1)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
    const bad = stub({ "/user/repos": () => new Response("", { status: 401 }) });
    await expect(new GitHubRepoProvider("x", bad.f).listRepos("t", 1)).rejects.toMatchObject({
      code: "VALIDATION",
    });
  });

  it("finds README images, resolving relative paths and dropping badges", () => {
    expect(
      readmeImages('<img src="./a.png"> ![](b.jpg) ![x](https://x.io/c.webp)', "o/r", "main"),
    ).toEqual([
      "https://raw.githubusercontent.com/o/r/main/a.png",
      "https://raw.githubusercontent.com/o/r/main/b.jpg",
      "https://x.io/c.webp",
    ]);
  });
});

describe("GitHubImageFetcher", () => {
  const png = () =>
    new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/png" } });

  it("fetches an allowed host, and refuses other hosts and http without any request", async () => {
    const { f, calls } = stub({ "raw.githubusercontent.com": png });
    const img = new GitHubImageFetcher(f);
    expect(await img.fetch("https://raw.githubusercontent.com/o/r/main/a.png")).toMatchObject({
      mime: "image/png",
    });
    expect(await img.fetch("https://evil.example/a.png")).toBeNull();
    expect(await img.fetch("http://raw.githubusercontent.com/a.png")).toBeNull();
    expect(await img.fetch("https://github.com/o/r/blob/main/a.png")).toBeNull();
    expect(await img.fetch("not a url")).toBeNull();
    expect(calls).toHaveLength(1);
  });

  it("re-checks every redirect hop, so an allowed host can't bounce to an internal one", async () => {
    const { f, calls } = stub({
      "raw.githubusercontent.com": () =>
        new Response(null, { status: 302, headers: { location: "http://169.254.169.254/latest" } }),
    });
    expect(
      await new GitHubImageFetcher(f).fetch("https://raw.githubusercontent.com/a.png"),
    ).toBeNull();
    expect(calls).toHaveLength(1);
  });

  it("refuses non-images and oversized files", async () => {
    const html = stub({
      "raw.githubusercontent.com": () =>
        new Response("<html>", { headers: { "content-type": "text/html" } }),
    });
    expect(
      await new GitHubImageFetcher(html.f).fetch("https://raw.githubusercontent.com/a"),
    ).toBeNull();
    const big = stub({
      "raw.githubusercontent.com": () =>
        new Response(new Uint8Array(10), {
          headers: { "content-type": "image/png", "content-length": String(6 * 1024 * 1024) },
        }),
    });
    expect(
      await new GitHubImageFetcher(big.f).fetch("https://raw.githubusercontent.com/a.png"),
    ).toBeNull();
  });
});

describe("deploy providers", () => {
  it("Vercel: test call, repo match, and the latest production deploy; GET only", async () => {
    const { f, calls } = stub({
      "/v10/projects": () => json({ projects: [{ id: "prj_1" }] }),
      "/v7/deployments": () =>
        json({
          deployments: [{ url: "site.vercel.app", readyState: "READY", ready: 1_765_000_000_000 }],
        }),
    });
    const v = new VercelDeployProvider("tok", f);
    await v.check();
    expect(await v.findByRepo("o/r")).toEqual({ provider: "vercel", projectId: "prj_1" });
    const info = await v.latest({ provider: "vercel", projectId: "prj_1" });
    expect(info).toMatchObject({ url: "https://site.vercel.app", state: "ready" });
    expect(info.deployedAt?.getTime()).toBe(1_765_000_000_000);
    expect(calls.map((c) => c.init?.method)).toEqual(["GET", "GET", "GET"]);
    expect(calls[2]!.url).toContain("target=production");
  });

  it("Netlify: matches a site by its repo url and reads the newest deploy", async () => {
    const { f } = stub({
      "/deploys": () =>
        json([
          {
            state: "ready",
            ssl_url: "https://x.netlify.app",
            published_at: "2026-12-01T00:00:00Z",
          },
        ]),
      "/sites": () =>
        json([
          { id: "s0", build_settings: { repo_url: "https://github.com/o/other" } },
          { id: "s1", build_settings: { repo_url: "https://github.com/O/R.git" } },
        ]),
    });
    const n = new NetlifyDeployProvider("tok", f);
    expect(await n.findByRepo("o/r")).toEqual({ provider: "netlify", projectId: "s1" });
    expect(await n.latest({ provider: "netlify", projectId: "s1" })).toMatchObject({
      state: "ready",
      url: "https://x.netlify.app",
    });
  });

  it("turns a refused token into a clear error", async () => {
    const { f } = stub({ "/sites": () => new Response("", { status: 401 }) });
    await expect(new NetlifyDeployProvider("bad", f).check()).rejects.toMatchObject({
      code: "VALIDATION",
      message: expect.stringContaining("refused the token"),
    });
  });

  it("the factory picks the provider by id", () => {
    expect(deployProviders()("vercel", "t").id).toBe("vercel");
    expect(deployProviders()("netlify", "t").id).toBe("netlify");
  });
});

describe("UmamiAnalytics", () => {
  const range = { from: new Date("2026-12-01"), to: new Date("2026-12-08"), tz: "UTC" };
  const cfg = {
    baseUrl: "https://stats.example",
    websiteId: "w1",
    username: "api",
    password: "pw",
  };

  it("logs in once, reads stats, series, top and active", async () => {
    const { f, calls } = stub({
      "/api/auth/login": () => json({ token: "T1" }),
      "/stats?": () => json({ pageviews: 40, visitors: 12 }),
      "/pageviews?": () =>
        json({ pageviews: [{ x: "2026-12-01", y: 5 }], sessions: [{ x: "2026-12-01", y: 3 }] }),
      "/metrics?": () =>
        json([
          { x: "/blog", y: 9 },
          { x: "", y: 2 },
        ]),
      "/active?": () => json({ visitors: 2 }),
    });
    const u = new UmamiAnalytics(cfg, f);
    expect(await u.summary(range)).toEqual({ views: 40, visitors: 12 });
    expect(await u.series(range, "day")).toEqual([{ t: "2026-12-01", views: 5, visitors: 3 }]);
    expect(await u.top(range, "referrer", 5)).toEqual([
      { key: "/blog", value: 9 },
      { key: "(direct)", value: 2 },
    ]);
    expect(await u.activeNow()).toBe(2);
    expect(calls.filter((c) => c.url.includes("/auth/login"))).toHaveLength(1);
    expect(calls.find((c) => c.url.includes("/metrics"))!.url).toContain("type=referrer");
  });

  it("refreshes the token once on a 401 and then succeeds", async () => {
    let n = 0;
    const { f, calls } = stub({
      "/api/auth/login": () => json({ token: `T${++n}` }),
      "/stats?": () =>
        new Response(JSON.stringify({ pageviews: 1, visitors: 1 }), {
          status: n === 1 ? 401 : 200,
        }),
    });
    expect(await new UmamiAnalytics(cfg, f).summary(range)).toEqual({ views: 1, visitors: 1 });
    expect(calls.filter((c) => c.url.includes("/auth/login"))).toHaveLength(2);
  });

  it("accepts the older {value} stats shape", async () => {
    const { f } = stub({
      "/api/auth/login": () => json({ token: "T" }),
      "/stats?": () => json({ pageviews: { value: 7 }, visitors: { value: 3 } }),
    });
    expect(await new UmamiAnalytics(cfg, f).summary(range)).toEqual({ views: 7, visitors: 3 });
  });
});
