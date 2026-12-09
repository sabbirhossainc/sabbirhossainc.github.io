"use client";

import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { updateMediaAlt } from "@/server/admin/actions";

export function AltEditor({ id, alt }: { id: string; alt: string }) {
  const [v, setV] = useState(alt);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await updateMediaAlt(id, v);
          if (r.ok) toast.success("Saved");
          else toast.error(r.message);
        });
      }}
    >
      <Input aria-label="Alt text" value={v} onChange={(e) => setV(e.target.value)} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        Save
      </Button>
    </form>
  );
}
