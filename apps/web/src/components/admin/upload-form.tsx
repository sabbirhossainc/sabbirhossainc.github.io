"use client";

import type { ActionResult } from "@portfolio/contracts";
import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { notifyError, notifyFailure, notifySuccess, safeAction } from "@/lib/notify";
import { checkUpload, describeAccept, UPLOAD_MAX_LABEL } from "@/lib/uploads";

/**
 * File upload through a server action. The file's type and size are checked
 * here first, so a file the server would refuse is never sent; the server
 * checks again and its reasons are shown when it refuses.
 */
export function UploadForm({
  action,
  accept,
  withAlt = false,
  defaultAlt = "",
  label = "Upload",
}: {
  action: (form: FormData) => Promise<ActionResult<unknown>>;
  accept: string;
  withAlt?: boolean;
  /** Prefills the alt text, e.g. with the current image's. */
  defaultAlt?: string;
  label?: string;
}) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, start] = useTransition();
  // Unique per form: a page can hold several (the profile photo and the résumé).
  const id = useId();
  return (
    <form
      ref={ref}
      className="grid max-w-md gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const file = fd.get("file");
        if (file instanceof File && file.size > 0) {
          const problem = checkUpload(file, accept);
          if (problem) {
            setErrors([problem.title, problem.description]);
            return void notifyError(problem.title, problem.description);
          }
        }
        start(async () => {
          const r = await safeAction(() => action(fd));
          if (!r.ok) {
            setErrors([r.message, ...Object.values(r.fieldErrors ?? {}).flat()]);
            return void notifyFailure(r);
          }
          setErrors([]);
          ref.current?.reset();
          notifySuccess("Uploaded", file instanceof File ? file.name : undefined);
          router.refresh();
        });
      }}
    >
      <label className="text-sm font-medium" htmlFor={`${id}-file`}>
        File
      </label>
      <Input
        id={`${id}-file`}
        name="file"
        type="file"
        accept={accept}
        required
        aria-describedby={`${id}-file-hint`}
        onChange={() => setErrors([])}
      />
      <p id={`${id}-file-hint`} className="text-xs text-muted-foreground">
        {describeAccept(accept)}, up to {UPLOAD_MAX_LABEL}.
      </p>
      {withAlt && (
        <>
          <label className="text-sm font-medium" htmlFor={`${id}-alt`}>
            Alt text (required)
          </label>
          <Input id={`${id}-alt`} name="alt" required maxLength={300} defaultValue={defaultAlt} />
        </>
      )}
      {errors.length > 0 && (
        <ul role="alert" className="text-sm text-destructive">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Uploading…" : label}
        </Button>
      </div>
    </form>
  );
}
