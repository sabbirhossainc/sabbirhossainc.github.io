"use client";

import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { useState, useTransition } from "react";
import { runAction } from "@/lib/notify";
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
          await runAction(() => updateMediaAlt(id, v), "Alt text saved");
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
