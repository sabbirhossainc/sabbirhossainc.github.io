"use client";

import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { notifyFailure, notifySuccess, safeAction } from "@/lib/notify";
import type { ActionResult } from "@portfolio/contracts";

/** Paste a provider token. The server tests it with one read call before storing it. */
export function TokenForm({
  provider,
  label,
  save,
}: {
  provider: "vercel" | "netlify";
  label: string;
  save: (raw: Record<string, unknown>) => Promise<ActionResult<null>>;
}) {
  const id = useId();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [expires, setExpires] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await safeAction(() =>
        save({
          provider,
          token,
          expiresAt: expires ? new Date(`${expires}T23:59:59Z`).toISOString() : null,
          scopeNote: "deploy status",
        }),
      );
      if (r.ok) {
        setToken("");
        setErrors({});
        notifySuccess(`${label} token tested and saved`);
        router.refresh();
      } else {
        setErrors(r.fieldErrors ?? {});
        notifyFailure(r);
      }
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-3" noValidate>
      <div className="grid gap-1.5">
        <label htmlFor={`${id}-t`} className="text-sm font-medium">
          {label} token
        </label>
        <Input
          id={`${id}-t`}
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={token}
          onChange={(e) => setToken(e.target.value)}
          aria-invalid={errors.token ? true : undefined}
          aria-describedby={errors.token ? `${id}-te` : undefined}
        />
        {errors.token && (
          <p id={`${id}-te`} className="text-sm text-destructive">
            {errors.token.join(" ")}
          </p>
        )}
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={`${id}-e`} className="text-sm font-medium">
          Expires on (the date you chose at {label})
        </label>
        <Input
          id={`${id}-e`}
          type="date"
          value={expires}
          onChange={(e) => setExpires(e.target.value)}
        />
        {errors.expiresAt && (
          <p className="text-sm text-destructive">{errors.expiresAt.join(" ")}</p>
        )}
      </div>
      <Button
        type="submit"
        disabled={pending || token.trim().length < 8}
        className="justify-self-start"
      >
        {pending ? "Testing…" : "Test and save"}
      </Button>
    </form>
  );
}
