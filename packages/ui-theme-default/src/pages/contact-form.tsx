"use client";

import type { ContactResult, Locale } from "@portfolio/contracts";
import type { ThemeActions } from "@portfolio/contracts/theme";
import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { Textarea } from "@portfolio/ui/components/textarea";
import { CheckCircle2 } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { ui } from "../strings";
import { Turnstile } from "./turnstile";

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error?.length ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error[0]}
        </p>
      ) : null}
    </div>
  );
}

/** Name, email, subject, message; honeypot and fill-time travel as hidden fields. */
export function ContactForm({
  action,
  siteKey,
  locale,
}: {
  action: ThemeActions["contact"];
  siteKey: string | null;
  locale: Locale;
}) {
  const t = ui(locale);
  const [state, submit, pending] = useActionState<ContactResult | null, FormData>(action, null);
  const [startedAt, setStartedAt] = useState(0);
  useEffect(() => setStartedAt(Date.now()), []);

  if (state?.ok) {
    return (
      <div role="status" className="glass-card flex items-start gap-3 rounded-xl border p-6">
        <CheckCircle2 aria-hidden className="mt-0.5 size-5 text-primary" />
        <div>
          <p className="font-heading font-semibold">{t.formThanks}</p>
          <p className="text-sm text-muted-foreground">{t.formReply}</p>
        </div>
      </div>
    );
  }

  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const aria = (k: string) =>
    errors[k]?.length ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {};

  return (
    <form
      action={submit}
      className="glass-card flex flex-col gap-5 rounded-xl border p-6 sm:p-8"
      noValidate={false}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label={t.formName} error={errors.name}>
          <Input
            id="name"
            name="name"
            required
            maxLength={100}
            autoComplete="name"
            {...aria("name")}
          />
        </Field>
        <Field id="email" label={t.formEmail} error={errors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            required
            maxLength={200}
            autoComplete="email"
            {...aria("email")}
          />
        </Field>
      </div>
      <Field id="subject" label={t.formSubject} error={errors.subject}>
        <Input id="subject" name="subject" maxLength={150} {...aria("subject")} />
      </Field>
      <Field id="body" label={t.formMessage} error={errors.body}>
        <Textarea
          id="body"
          name="body"
          required
          minLength={10}
          maxLength={5000}
          rows={7}
          {...aria("body")}
        />
      </Field>
      {/* Honeypot: hidden from people and assistive tech; bots fill it. */}
      <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">{t.formWebsite}</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="startedAt" value={startedAt || ""} />
      {siteKey ? <Turnstile siteKey={siteKey} resetKey={state} /> : null}
      {state && !state.ok ? (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
      <div>
        <Button type="submit" disabled={pending || !siteKey}>
          {pending ? t.formSending : t.formSend}
        </Button>
        {!siteKey ? <p className="mt-2 text-sm text-muted-foreground">{t.formOffline}</p> : null}
      </div>
    </form>
  );
}
