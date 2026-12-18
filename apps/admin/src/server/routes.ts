import { safeNext, verifyUrl } from "./verify-url";

/**
 * What the admin host serves: /admin and its sub-paths, and Better Auth under
 * /api/auth. Its bare "/" goes to the admin; anything else is a plain 404.
 */
export type AdminRoute = "to-admin" | "not-found" | "auth" | "admin";

export function adminRoute(path: string): AdminRoute {
  if (path === "/") return "to-admin";
  if (path === "/api/auth" || path.startsWith("/api/auth/")) return "auth";
  if (path === "/admin" || path.startsWith("/admin/")) return "admin";
  return "not-found";
}

export type OwnerStatus = "signed-out" | "not-owner" | "needs-factor" | "ok";

/** What the proxy does with an admin page request, given the owner check. */
export type GateDecision =
  | { kind: "not-found" }
  | { kind: "redirect"; to: string }
  /** Serve the page, with the strict CSP. */
  | { kind: "page" };

export function gate(path: string, search: URLSearchParams, status: OwnerStatus): GateDecision {
  if (status === "not-owner") return { kind: "not-found" };
  if (path === "/admin/sign-in")
    return status === "ok" ? { kind: "redirect", to: "/admin" } : { kind: "page" };
  if (status === "signed-out") return { kind: "redirect", to: "/admin/sign-in" };
  if (path === "/admin/verify")
    return status === "ok" && !search.has("fresh")
      ? { kind: "redirect", to: safeNext(search.get("next")) }
      : { kind: "page" };
  if (status === "needs-factor") {
    const qs = search.toString();
    return { kind: "redirect", to: verifyUrl("factor", path + (qs ? `?${qs}` : "")) };
  }
  return { kind: "page" };
}
