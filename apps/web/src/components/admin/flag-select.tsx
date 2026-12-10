"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { setFlag } from "@/server/admin/actions";

const STATES = [
  ["hidden", "Hidden (404)"],
  ["preview", "Preview (owner only)"],
  ["coming_soon", "Coming soon"],
  ["live", "Live"],
] as const;

export function FlagSelect({
  flagKey,
  state,
  note,
}: {
  flagKey: string;
  state: string;
  note: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <select
      aria-label={`State of ${flagKey}`}
      defaultValue={state}
      disabled={pending}
      className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
      onChange={(e) => {
        const v = e.target.value;
        start(async () => {
          const r = await setFlag(flagKey, v, note);
          if (!r.ok) toast.error(r.message);
          else toast.success("Saved");
          router.refresh();
        });
      }}
    >
      {STATES.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}
