/**
 * Where the admin lives. With ADMIN_HOST set (production: admin.sabbirhossain.dev)
 * the two hosts are split: the admin host serves only /admin (its bare "/" goes
 * to the admin), and the public host answers 404 for /admin. With it unset
 * (local development, previews) one host serves both, as before.
 */
export type HostRule = "pass" | "not-found" | "to-admin";

const isAdminPath = (path: string) => path === "/admin" || path.startsWith("/admin/");

export function hostRule(host: string, path: string, adminHost: string | undefined): HostRule {
  if (!adminHost) return "pass";
  if (host.toLowerCase() === adminHost.toLowerCase()) {
    if (path === "/") return "to-admin";
    return isAdminPath(path) ? "pass" : "not-found";
  }
  return isAdminPath(path) ? "not-found" : "pass";
}
