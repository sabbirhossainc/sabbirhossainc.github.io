"use client";

import type { ActionResult } from "@portfolio/contracts";
import { Button } from "@portfolio/ui/components/button";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { notifyFailure, notifySuccess, safeAction } from "@/lib/notify";

/** A two-step button for destructive actions (no browser dialogs). */
export function ConfirmButton({
  action,
  label,
  confirmLabel = "Yes, delete",
  after,
  variant = "destructive",
}: {
  action: () => Promise<ActionResult<unknown>>;
  label: string;
  confirmLabel?: string;
  after?: string;
  variant?: "destructive" | "outline" | "secondary";
}) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();
  if (!armed)
    return (
      <Button type="button" variant={variant} onClick={() => setArmed(true)}>
        {label}
      </Button>
    );
  return (
    <span className="inline-flex items-center gap-2">
      <Button
        type="button"
        variant="destructive"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await safeAction(action);
            // A redirect (e.g. to re-verify) resolves to nothing; the router is already moving.
            if (!r) return;
            if (!r.ok) return void notifyFailure(r);
            notifySuccess("Done");
            if (after) router.push(after);
            else router.refresh();
          })
        }
      >
        {pending ? "Working…" : confirmLabel}
      </Button>
      <Button type="button" variant="ghost" onClick={() => setArmed(false)}>
        Cancel
      </Button>
    </span>
  );
}
