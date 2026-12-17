import type { ActionResult } from "@portfolio/contracts";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { UPLOAD_MAX_LABEL } from "./uploads";

/**
 * The one way the admin shows feedback: shadcn's toast (Sonner), mounted once
 * in components/document.tsx. Every toast has a short title and, when there is
 * more to say, a description with the details.
 */

export type Failure = Extract<ActionResult<unknown>, { ok: false }>;

export function notifySuccess(title: string, description?: ReactNode) {
  toast.success(title, description ? { description } : undefined);
}

/**
 * A success toast for a result, plus a warning toast when the result carries
 * one (the change was saved, but the public site didn't refresh).
 */
export function notifySaved(r: { warning?: string }, title: string, description?: ReactNode) {
  notifySuccess(title, description);
  if (r.warning) toast.warning("The public site didn't refresh yet", { description: r.warning });
}

export function notifyError(title: string, description?: ReactNode) {
  toast.error(title, description ? { description } : undefined);
}

const fieldLabel = (key: string) =>
  key === "_" ? "" : key.charAt(0).toUpperCase() + key.slice(1).replace(/([a-z])([A-Z])/g, "$1 $2");

/** The field errors as a list, or null when there are none. */
function fieldErrorList(fieldErrors: Failure["fieldErrors"]): ReactNode {
  const rows = Object.entries(fieldErrors ?? {}).filter(([, msgs]) => msgs.length > 0);
  if (rows.length === 0) return null;
  return (
    <ul className="mt-1 list-disc space-y-0.5 pl-4">
      {rows.map(([key, msgs]) => (
        <li key={key}>
          {fieldLabel(key) && <span className="font-medium">{fieldLabel(key)}: </span>}
          {msgs.join(", ")}
        </li>
      ))}
    </ul>
  );
}

/** Toasts a failed action: its message as the title, its field errors underneath. */
export function notifyFailure(r: Failure) {
  const details =
    fieldErrorList(r.fieldErrors) ??
    (r.code === "INTERNAL"
      ? "Try again. If it keeps happening, check the server logs."
      : r.code === "RATE_LIMITED"
        ? "Wait a moment, then try again."
        : r.code === "FORBIDDEN"
          ? "Your session may have expired. Sign in again."
          : undefined);
  notifyError(r.message, details);
}

/** A thrown error from calling a server action, as a failed result. */
export function failureOf(err: unknown): Failure {
  const msg = err instanceof Error ? err.message : String(err);
  if (/body exceeded|payload too large|\b413\b/i.test(msg))
    return {
      ok: false,
      code: "VALIDATION",
      message: "File too large",
      fieldErrors: { file: [`The limit is ${UPLOAD_MAX_LABEL}.`] },
    };
  if (/unexpected response/i.test(msg))
    return {
      ok: false,
      code: "INTERNAL",
      message: "The server refused the request",
      fieldErrors: { _: [`If you were uploading a file, it may be over ${UPLOAD_MAX_LABEL}.`] },
    };
  if (err instanceof TypeError || /failed to fetch|network/i.test(msg))
    return {
      ok: false,
      code: "INTERNAL",
      message: "Couldn't reach the server",
      fieldErrors: { _: ["Check your connection and try again."] },
    };
  return { ok: false, code: "INTERNAL", message: "Something went wrong on the server" };
}

/**
 * Calls a server action and always returns a result: a network failure, a
 * request the server refused (e.g. a body over the size limit) or a crash
 * becomes a failed result instead of an exception, so the page's error
 * boundary never replaces the form.
 */
export async function safeAction<R>(fn: () => Promise<R>): Promise<R | Failure> {
  try {
    return await fn();
  } catch (err) {
    // Next.js signals redirect() and notFound() by throwing: let those through.
    const digest = (err as { digest?: unknown } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_")) throw err;
    console.error("[admin] action failed", err);
    return failureOf(err);
  }
}

/** safeAction, then a toast for either outcome. Returns the result. */
export async function runAction<T>(
  fn: () => Promise<ActionResult<T>>,
  success?: string | ((data: T) => string),
): Promise<ActionResult<T>> {
  const r: ActionResult<T> = await safeAction(fn);
  if (!r.ok) notifyFailure(r);
  else if (success) notifySaved(r, typeof success === "function" ? success(r.data) : success);
  return r;
}
