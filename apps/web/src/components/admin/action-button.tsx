"use client";

import type { ActionResult } from "@portfolio/contracts";
import { Button } from "@portfolio/ui/components/button";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { notifyFailure, notifySuccess, safeAction } from "@/lib/notify";

/** Runs one bound server action, then refreshes the page. */
export function ActionButton({
  action,
  children,
  variant = "outline",
  size = "sm",
  success = "Saved",
}: {
  action: () => Promise<ActionResult<unknown>>;
  children: React.ReactNode;
  variant?: "default" | "outline" | "secondary" | "ghost" | "destructive";
  size?: "sm" | "default" | "xs";
  success?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await safeAction(action);
          if (!r) return;
          if (!r.ok) return void notifyFailure(r);
          notifySuccess(success);
          router.refresh();
        })
      }
    >
      {children}
    </Button>
  );
}
