/** URL helpers for the second-factor redirect, shared by proxy.ts and the guard. */

/** Only same-site admin paths; anything else falls back to the dashboard. */
export function safeNext(next: string | null | undefined): string {
  if (!next || next.includes("\\") || !/^\/admin(?:[/?#]|$)/.test(next)) return "/admin";
  if (next.startsWith("/admin/verify") || next.startsWith("/admin/sign-in")) return "/admin";
  return next;
}

export function verifyUrl(kind: "factor" | "fresh", next: string) {
  const q = new URLSearchParams();
  if (kind === "fresh") q.set("fresh", "1");
  const back = safeNext(next);
  if (back !== "/admin") q.set("next", back);
  const s = q.toString();
  return s ? `/admin/verify?${s}` : "/admin/verify";
}
