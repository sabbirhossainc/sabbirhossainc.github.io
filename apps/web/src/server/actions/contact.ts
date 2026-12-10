"use server";

import type { ContactResult, Locale } from "@portfolio/contracts";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { labels } from "../view-models/labels";
import { toResult } from "@portfolio/portfolio-sdk";
import { humanCheck, sdk } from "../container";
import { clientIp, hashIp } from "./request";

/**
 * Contact form: Turnstile is verified here, on the server; the SDK then
 * applies the rate limit, honeypot and minimum fill time, stores the
 * message and emails the owner.
 */
export async function submitContact(
  locale: Locale,
  _prev: ContactResult | null,
  form: FormData,
): Promise<ContactResult> {
  const result = await send(form);
  return hasLocale(routing.locales, locale) && locale !== "en"
    ? localizeErrors(result, locale)
    : result;
}

/** Server messages come from the SDK in English; on /bn they are swapped for Bangla ones. */
function localizeErrors(r: ContactResult, locale: Locale): ContactResult {
  if (r.ok) return r;
  const t = labels(locale);
  const message = /complete the check/i.test(r.message ?? "")
    ? t.formCheck
    : /too many/i.test(r.message ?? "")
      ? t.formRate
      : r.fieldErrors && Object.keys(r.fieldErrors).length
        ? t.formInvalid
        : t.formFailed;
  const fieldErrors = r.fieldErrors
    ? Object.fromEntries(Object.keys(r.fieldErrors).map((k) => [k, [t.formInvalid]]))
    : r.fieldErrors;
  return { ...r, message, fieldErrors };
}

async function send(form: FormData): Promise<ContactResult> {
  return toResult(
    async () => {
      const ip = await clientIp();
      const token = String(form.get("cf-turnstile-response") ?? "");
      const humanVerified = await humanCheck.verify(token, ip);
      const raw = {
        name: form.get("name"),
        email: form.get("email"),
        subject: form.get("subject") ?? "",
        body: form.get("body"),
        website: form.get("website") ?? "",
        startedAt: form.get("startedAt"),
      };
      return sdk.public.inbox.submit(raw, { ipHash: hashIp(ip), humanVerified });
    },
    (err) => console.error("[contact]", err),
  );
}
