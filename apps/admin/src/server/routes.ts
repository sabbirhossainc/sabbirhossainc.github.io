import { safeNext, verifyUrl } from "./verify-url";

/**
 * What the admin host serves: the admin at its root ("/" is the dashboard) and
 * Better Auth under /api/auth. The old /admin prefix and any other /api path
 * are a plain 404.
 */
export type AdminRoute = "not-found" | "auth" | "admin";

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

export function adminRoute(path: string): AdminRoute {
  if (under(path, "/api/auth")) return "auth";
  if (under(path, "/api") || under(path, "/admin")) return "not-found";
  return "admin";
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
  if (path === "/sign-in")
    return status === "ok" ? { kind: "redirect", to: "/" } : { kind: "page" };
  if (status === "signed-out") return { kind: "redirect", to: "/sign-in" };
  if (path === "/verify")
    return status === "ok" && !search.has("fresh")
      ? { kind: "redirect", to: safeNext(search.get("next")) }
      : { kind: "page" };
  if (status === "needs-factor") {
    const qs = search.toString();
    return { kind: "redirect", to: verifyUrl("factor", path + (qs ? `?${qs}` : "")) };
  }
  return { kind: "page" };
}
