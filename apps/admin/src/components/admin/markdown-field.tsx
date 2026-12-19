"use client";

import { Button } from "@portfolio/ui/components/button";
import { Textarea } from "@portfolio/ui/components/textarea";
import { useState, useTransition } from "react";
import { previewMarkdown } from "@/server/admin/actions";
import { safeAction } from "@/lib/notify";

/** Markdown with a live preview rendered by the site's own sanitising pipeline. */
export function MarkdownField({
  value,
  onChange,
  rows = 14,
  ...rest
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  id: string;
  name: string;
  "aria-invalid"?: boolean | undefined;
  "aria-describedby"?: string | undefined;
}) {
  const [html, setHtml] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const show = () =>
    start(async () => {
      const r = await safeAction(() => previewMarkdown(value));
      setHtml(r.ok ? r.data.html : `<p>${r.message}</p>`);
    });
  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant={html === null ? "secondary" : "ghost"}
          onClick={() => setHtml(null)}
        >
          Write
        </Button>
        <Button
          type="button"
          size="sm"
          variant={html === null ? "ghost" : "secondary"}
          onClick={show}
          disabled={pending}
        >
          {pending ? "Rendering…" : "Preview"}
        </Button>
      </div>
      {html === null ? (
        <Textarea
          {...rest}
          rows={rows}
          className="font-mono"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <div
          data-slot="markdown-preview"
          className="rounded-md bg-card p-4 ring-1 ring-line"
          // Rendered and sanitised on the server (rehype-sanitize).
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </div>
  );
}
