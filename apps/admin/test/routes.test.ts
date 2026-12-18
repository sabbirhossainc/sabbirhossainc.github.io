import { describe, expect, it } from "vitest";
import { adminRoute, gate } from "../src/server/routes";

const q = (s = "") => new URLSearchParams(s);

describe("adminRoute", () => {
  it("sends the bare host to the admin", () => {
    expect(adminRoute("/")).toBe("to-admin");
  });
  it("serves the admin and Better Auth", () => {
    expect(adminRoute("/admin")).toBe("admin");
    expect(adminRoute("/admin/articles/1")).toBe("admin");
    expect(adminRoute("/api/auth")).toBe("auth");
    expect(adminRoute("/api/auth/callback/github")).toBe("auth");
  });
  it("answers 404 for everything else", () => {
    for (const p of ["/about", "/blog/x", "/administrator", "/api/revalidate", "/api/authx"])
      expect(adminRoute(p)).toBe("not-found");
  });
});

describe("gate", () => {
  it("hides the admin from a signed-in stranger", () => {
    expect(gate("/admin", q(), "not-owner")).toEqual({ kind: "not-found" });
    expect(gate("/admin/sign-in", q(), "not-owner")).toEqual({ kind: "not-found" });
  });
  it("sends a visitor without a session to sign in", () => {
    expect(gate("/admin", q(), "signed-out")).toEqual({ kind: "redirect", to: "/admin/sign-in" });
    expect(gate("/admin/sign-in", q(), "signed-out")).toEqual({ kind: "page" });
  });
  it("asks for a second factor and comes back", () => {
    expect(gate("/admin/media", q("page=2"), "needs-factor")).toEqual({
      kind: "redirect",
      to: "/admin/verify?next=%2Fadmin%2Fmedia%3Fpage%3D2",
    });
    expect(gate("/admin/verify", q("next=/admin/media"), "needs-factor")).toEqual({ kind: "page" });
  });
  it("lets the owner in and skips sign-in and verify", () => {
    expect(gate("/admin", q(), "ok")).toEqual({ kind: "page" });
    expect(gate("/admin/sign-in", q(), "ok")).toEqual({ kind: "redirect", to: "/admin" });
    expect(gate("/admin/verify", q("next=/admin/media"), "ok")).toEqual({
      kind: "redirect",
      to: "/admin/media",
    });
    expect(gate("/admin/verify", q("fresh=1"), "ok")).toEqual({ kind: "page" });
  });
});
