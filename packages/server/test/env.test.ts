import { describe, expect, it } from "vitest";
import { readEnv } from "../src/env";

describe("readEnv", () => {
  it("falls back to development defaults outside production", () => {
    const env = readEnv({ NODE_ENV: "development" });
    expect(env.PRODUCTION).toBe(false);
    expect(env.SITE_URL).toBe("http://localhost:3000");
    expect(env.BETTER_AUTH_URL).toBe("http://localhost:3001");
    expect(env.REVALIDATE_SECRET).toBe("dev-only-revalidate-secret");
    expect(env.UPLOADS_DIR).toBeUndefined();
  });

  it("trims a trailing slash from SITE_URL", () => {
    expect(readEnv({ SITE_URL: "https://example.dev/" }).SITE_URL).toBe("https://example.dev");
  });

  it("refuses a missing secret in production, but only when it is read", () => {
    const env = readEnv({ NODE_ENV: "production", SECRET_BOX_KEY: "k" });
    expect(env.SECRET_BOX_KEY).toBe("k");
    expect(() => env.REVALIDATE_SECRET).toThrow("Missing environment variable REVALIDATE_SECRET");
    expect(() => env.TURNSTILE_SECRET_KEY).toThrow(/TURNSTILE_SECRET_KEY/);
  });

  it("reads each value once", () => {
    const source: Record<string, string | undefined> = { SITE_URL: "https://a.dev" };
    const env = readEnv(source);
    expect(env.SITE_URL).toBe("https://a.dev");
    source.SITE_URL = "https://b.dev";
    expect(env.SITE_URL).toBe("https://a.dev");
  });
});
