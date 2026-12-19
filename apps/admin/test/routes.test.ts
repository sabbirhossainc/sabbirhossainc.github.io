import { describe, expect, it } from "vitest";
import { adminRoute, gate } from "../src/server/routes";
import { safeNext } from "../src/server/verify-url";

const q = (s = "") => new URLSearchParams(s);

describe("adminRoute", () => {
  it("serves the admin at the host's root, and Better Auth", () => {
    for (const p of ["/", "/articles/1", "/sign-in", "/verify", "/administrator", "/about"])
      expect(adminRoute(p), p).toBe("admin");
    expect(adminRoute("/api/auth")).toBe("auth");
    expect(adminRoute("/api/auth/callback/github")).toBe("auth");
  });
  it("answers a plain 404 for the old /admin prefix", () => {
    for (const p of ["/admin", "/admin/", "/admin/skills", "/admin/sign-in"])
      expect(adminRoute(p), p).toBe("not-found");
  });
  it("answers 404 for any other API path", () => {
    for (const p of ["/api/revalidate", "/api/authx", "/api"])
      expect(adminRoute(p), p).toBe("not-found");
  });
});

describe("safeNext", () => {
  it("keeps a same-site admin path", () => {
    expect(safeNext("/media?page=2")).toBe("/media?page=2");
    expect(safeNext("/")).toBe("/");
  });
  it("falls back to the dashboard for anything off-site or looping", () => {
    for (const p of [
      null,
      "",
      "media",
      "//evil.example",
      "/\\evil.example",
      "https://evil.example",
      "/verify?x=1",
      "/sign-in",
      "/admin/media",
      "/api/auth/x",
    ])
      expect(safeNext(p), String(p)).toBe("/");
  });
});

describe("gate", () => {
  it("hides the admin from a signed-in stranger", () => {
    expect(gate("/", q(), "not-owner")).toEqual({ kind: "not-found" });
    expect(gate("/sign-in", q(), "not-owner")).toEqual({ kind: "not-found" });
  });
  it("sends a visitor without a session to sign in", () => {
    expect(gate("/", q(), "signed-out")).toEqual({ kind: "redirect", to: "/sign-in" });
    expect(gate("/sign-in", q(), "signed-out")).toEqual({ kind: "page" });
  });
  it("asks for a second factor and comes back", () => {
    expect(gate("/media", q("page=2"), "needs-factor")).toEqual({
      kind: "redirect",
      to: "/verify?next=%2Fmedia%3Fpage%3D2",
    });
    expect(gate("/verify", q("next=/media"), "needs-factor")).toEqual({ kind: "page" });
  });
  it("lets the owner in and skips sign-in and verify", () => {
    expect(gate("/", q(), "ok")).toEqual({ kind: "page" });
    expect(gate("/sign-in", q(), "ok")).toEqual({ kind: "redirect", to: "/" });
    expect(gate("/verify", q("next=/media"), "ok")).toEqual({
      kind: "redirect",
      to: "/media",
    });
    expect(gate("/verify", q("fresh=1"), "ok")).toEqual({ kind: "page" });
  });
});
