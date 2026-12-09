/**
 * Portfolio SDK: the only way the app reads or writes data (D19).
 * Services, ports and the public/admin clients arrive in Phase 3.
 */
export const SDK_VERSION = "0.0.0";

export type Result<T, E = { code: string; message: string }> =
  { ok: true; data: T } | { ok: false; error: E };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
