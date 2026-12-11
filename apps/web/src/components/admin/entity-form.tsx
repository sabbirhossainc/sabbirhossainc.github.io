"use client";

import type { ActionResult } from "@portfolio/contracts";
import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { Switch } from "@portfolio/ui/components/switch";
import { Textarea } from "@portfolio/ui/components/textarea";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { notifyFailure, notifySuccess, safeAction } from "@/lib/notify";
import type { FieldSpec } from "@/server/admin/form-spec";
import { MarkdownField } from "./markdown-field";

type Values = Record<string, unknown>;

/** Form value (strings for inputs) from a stored value. */
function toInput(f: FieldSpec, v: unknown): unknown {
  if (v === undefined) v = f.defaultValue;
  if (v === null || v === undefined) return f.kind === "boolean" ? false : "";
  if (f.kind === "list") return Array.isArray(v) ? v.join("\n") : String(v);
  if (f.kind === "datetime") {
    const d = v instanceof Date ? v : new Date(String(v));
    if (Number.isNaN(d.getTime())) return "";
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 16);
  }
  return f.kind === "boolean" ? !!v : String(v);
}

/** Stored value from the form, so the server's schema sees the right types. */
function fromInput(f: FieldSpec, v: unknown): unknown {
  if (f.kind === "boolean") return !!v;
  const s = String(v ?? "");
  if (f.kind === "list")
    return s
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
  if (s.trim() === "") return f.nullable ? null : f.required ? "" : undefined;
  if (f.kind === "number") return Number(s);
  if (f.kind === "datetime") return new Date(s).toISOString();
  return s;
}

/**
 * The generic admin form (b7c). Fields come from the SDK's Zod schema on the
 * server; the action parses with the same schema and returns field errors.
 */
export function EntityForm({
  fields,
  initial,
  action,
  references = {},
  submitLabel = "Save",
  after,
}: {
  fields: FieldSpec[];
  initial: Values;
  action: (values: Values) => Promise<ActionResult<unknown>>;
  references?: Record<string, { value: string; label: string }[]>;
  submitLabel?: string;
  /** Where to go after a successful save; `{id}` is replaced with the new id. */
  after?: string;
}) {
  const formId = useId();
  const router = useRouter();
  const [values, setValues] = useState<Values>(() =>
    Object.fromEntries(fields.map((f) => [f.name, toInput(f, initial[f.name])])),
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [pending, start] = useTransition();
  const set = (name: string, v: unknown) => setValues((s) => ({ ...s, [name]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const out: Values = {};
    for (const f of fields) {
      const v = fromInput(f, values[f.name]);
      if (v !== undefined) out[f.name] = v;
    }
    start(async () => {
      const r = await safeAction(() => action(out));
      if (r.ok) {
        setErrors({});
        notifySuccess("Saved");
        const id = (r.data as { id?: string } | null)?.id;
        if (after) router.push(after.replace("{id}", id ?? ""));
        else router.refresh();
      } else {
        setErrors(r.fieldErrors ?? {});
        notifyFailure(r);
      }
    });
  };

  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-5" noValidate>
      {errors._ && <p className="text-sm text-destructive">{errors._.join(" ")}</p>}
      {fields.map((f) => {
        const id = `${formId}-${f.name}`;
        const err = errors[f.name];
        const describedBy = [f.help && `${id}-help`, err && `${id}-err`].filter(Boolean).join(" ");
        const common = {
          id,
          name: f.name,
          "aria-invalid": err ? true : undefined,
          "aria-describedby": describedBy || undefined,
        } as const;
        const v = values[f.name];
        const options = f.kind === "reference" ? (references[f.name] ?? []) : f.options;
        return (
          <div key={f.name} className="grid gap-1.5">
            {f.kind === "boolean" ? (
              <div className="flex items-center gap-3">
                <Switch {...common} checked={!!v} onCheckedChange={(c) => set(f.name, c)} />
                <label htmlFor={id} className="text-sm font-medium">
                  {f.label}
                </label>
              </div>
            ) : (
              <label htmlFor={id} className="text-sm font-medium">
                {f.label}
                {f.required && <span className="text-muted-foreground"> (required)</span>}
              </label>
            )}
            {f.kind === "select" || f.kind === "reference" ? (
              <select
                {...common}
                value={String(v)}
                onChange={(e) => set(f.name, e.target.value)}
                className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
              >
                {(f.nullable || !f.required) && f.kind === "reference" && (
                  <option value="">—</option>
                )}
                {f.nullable && f.kind === "select" && <option value="">—</option>}
                {options?.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : f.kind === "markdown" ? (
              <MarkdownField {...common} value={String(v)} onChange={(x) => set(f.name, x)} />
            ) : f.kind === "textarea" || f.kind === "list" ? (
              <Textarea
                {...common}
                rows={f.kind === "list" ? 5 : 4}
                value={String(v)}
                onChange={(e) => set(f.name, e.target.value)}
              />
            ) : f.kind === "boolean" ? null : (
              <Input
                {...common}
                type={
                  f.kind === "number"
                    ? "number"
                    : f.kind === "url"
                      ? "url"
                      : f.kind === "date"
                        ? "date"
                        : f.kind === "month"
                          ? "month"
                          : f.kind === "datetime"
                            ? "datetime-local"
                            : "text"
                }
                maxLength={f.max}
                value={String(v)}
                onChange={(e) => set(f.name, e.target.value)}
              />
            )}
            {f.help && (
              <p id={`${id}-help`} className="text-xs text-muted-foreground">
                {f.help}
              </p>
            )}
            {err && (
              <p id={`${id}-err`} className="text-xs text-destructive">
                {err.join(" ")}
              </p>
            )}
          </div>
        );
      })}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
