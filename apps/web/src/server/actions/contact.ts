"use server";

import type { ContactResult } from "@portfolio/contracts";
import { toResult } from "@portfolio/portfolio-sdk";
import { humanCheck, sdk } from "../container";
import { clientIp, hashIp } from "./request";

/**
 * Contact form: Turnstile is verified here, on the server; the SDK then
 * applies the rate limit, honeypot and minimum fill time, stores the
 * message and emails the owner.
 */
export async function submitContact(
  _prev: ContactResult | null,
  form: FormData,
): Promise<ContactResult> {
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
