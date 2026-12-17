"use client";

import { Button } from "@portfolio/ui/components/button";
import { notifyError, notifySuccess } from "@/lib/notify";

/** Freshly made backup codes, shown once, with copy and download. */
export function BackupCodeList({ codes }: { codes: string[] }) {
  const text = `sabbirhossain.dev admin backup codes (each works once)\n\n${codes.join("\n")}\n`;
  return (
    <div className="grid gap-3">
      <ol
        data-testid="backup-codes"
        className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-md border p-4 font-mono text-sm"
      >
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            navigator.clipboard.writeText(text).then(
              () => notifySuccess("Copied"),
              () => notifyError("Copy failed", "Select the codes and copy them instead."),
            )
          }
        >
          Copy
        </Button>
        <Button type="button" variant="outline" size="sm" asChild>
          <a
            href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`}
            download="sabbirhossain-dev-backup-codes.txt"
          >
            Download
          </a>
        </Button>
      </div>
    </div>
  );
}
