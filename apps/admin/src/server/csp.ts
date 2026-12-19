/**
 * CSP for the admin: same-origin scripts only, no third-party hosts (no
 * Turnstile, analytics or frames there), and connections to this origin only.
 *
 * It still allows 'unsafe-inline' for scripts. The admin shell is prerendered
 * under Cache Components, and a prerendered shell can't carry a per-request
 * nonce, so a nonce policy would block Next.js's own bootstrap scripts. Making
 * it strict means a separate root layout for the admin and fully dynamic
 * rendering; revisit that if the admin ever takes untrusted input.
 */
export function adminCsp(dev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`,
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
}
