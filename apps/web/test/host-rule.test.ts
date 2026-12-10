import { describe, expect, it } from "vitest";
import { hostRule } from "../src/server/host-rule";

const ADMIN = "admin.example.dev";

describe("hostRule", () => {
  it("does nothing when no admin host is configured", () => {
    expect(hostRule("localhost:3000", "/admin", undefined)).toBe("pass");
    expect(hostRule("localhost:3000", "/about", undefined)).toBe("pass");
  });
  it("serves only the admin on the admin host", () => {
    expect(hostRule(ADMIN, "/", ADMIN)).toBe("to-admin");
    expect(hostRule(ADMIN, "/admin", ADMIN)).toBe("pass");
    expect(hostRule(ADMIN, "/admin/sign-in", ADMIN)).toBe("pass");
    expect(hostRule(ADMIN, "/blog", ADMIN)).toBe("not-found");
    expect(hostRule(ADMIN.toUpperCase(), "/admin", ADMIN)).toBe("pass");
  });
  it("hides the admin on the public host", () => {
    expect(hostRule("example.dev", "/admin", ADMIN)).toBe("not-found");
    expect(hostRule("example.dev", "/admin/media", ADMIN)).toBe("not-found");
    expect(hostRule("example.dev", "/administrator", ADMIN)).toBe("pass");
    expect(hostRule("example.dev", "/about", ADMIN)).toBe("pass");
  });
});
