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

/** SITE_URL if set; else the public host beside ADMIN_HOST; else this host ("/"). */
export function siteUrl(explicit: string | undefined, adminHost: string | undefined): string {
  if (explicit) return explicit.replace(/\/+$/, "") || "/";
  if (adminHost) {
    const host = adminHost.toLowerCase().replace(/^admin\./, "");
    // Local split hosts (admin.localhost:3000) run on plain HTTP.
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
    return `${local ? "http" : "https"}://${host}`;
  }
  return "/";
}
