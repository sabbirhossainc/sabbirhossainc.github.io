/** URL helpers for the second-factor redirect, shared by proxy.ts and the guard. */

/** Only same-site admin paths; anything else falls back to the dashboard. */
export function safeNext(next: string | null | undefined): string {
  if (!next || next.includes("\\") || !next.startsWith("/") || next.startsWith("//")) return "/";
  if (/^\/(verify|sign-in|admin|api)(?:[/?#]|$)/.test(next)) return "/";
  return next;
}

export function verifyUrl(kind: "factor" | "fresh", next: string) {
  const q = new URLSearchParams();
  if (kind === "fresh") q.set("fresh", "1");
  const back = safeNext(next);
  if (back !== "/") q.set("next", back);
  const s = q.toString();
  return s ? `/verify?${s}` : "/verify";
}
