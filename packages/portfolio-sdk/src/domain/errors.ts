import { ZodError } from "zod";

export type ErrorCode =
  "NOT_FOUND" | "VALIDATION" | "FORBIDDEN" | "CONFLICT" | "RATE_LIMITED" | "INTERNAL";

/** Thrown by services; mapped to a Result at the delivery edge. */
export class DomainError extends Error {
  override readonly name = "DomainError";
  constructor(
    readonly code: Exclude<ErrorCode, "INTERNAL">,
    message: string,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

export const notFound = (what: string) => new DomainError("NOT_FOUND", `${what} not found`);

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; code: ErrorCode; message: string; fieldErrors?: Record<string, string[]> };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });

/**
 * Runs `fn` and turns DomainError and ZodError into a safe Result. Anything
 * else is reported through `onUnknown` and becomes a generic INTERNAL result:
 * no stack traces or SQL reach the caller.
 */
export async function toResult<T>(
  fn: () => Promise<T>,
  onUnknown: (err: unknown) => void = () => {},
): Promise<Result<T>> {
  try {
    return ok(await fn());
  } catch (err) {
    if (err instanceof DomainError) {
      return err.fieldErrors
        ? { ok: false, code: err.code, message: err.message, fieldErrors: err.fieldErrors }
        : { ok: false, code: err.code, message: err.message };
    }
    if (err instanceof ZodError) {
      return {
        ok: false,
        code: "VALIDATION",
        message: "Check the highlighted fields",
        fieldErrors: fieldErrorsOf(err),
      };
    }
    onUnknown(err);
    return { ok: false, code: "INTERNAL", message: "Something went wrong" };
  }
}

export function fieldErrorsOf(err: ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
