/** The sidebar groups' open/closed state, kept in a cookie so the server paints it right (design D4). */
export const NAV_GROUPS_COOKIE = "admin_nav_groups";

/** Reads the cookie value into a map of group id to open; anything malformed is ignored. */
export function parseNavGroups(raw: string | undefined): Record<string, boolean> {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(decodeURIComponent(raw));
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(
        (e): e is [string, boolean] => typeof e[1] === "boolean" && /^[a-z-]{1,32}$/.test(e[0]),
      ),
    );
  } catch {
    return {};
  }
}

export function writeNavGroups(state: Record<string, boolean>) {
  document.cookie = `${NAV_GROUPS_COOKIE}=${encodeURIComponent(JSON.stringify(state))}; path=/; max-age=31536000; SameSite=Lax`;
}
