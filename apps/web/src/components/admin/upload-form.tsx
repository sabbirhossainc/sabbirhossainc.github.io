"use client";

import type { ActionResult } from "@portfolio/contracts";
import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

/** File upload through a server action; shows the server's reasons when refused. */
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
  return (
    <form
      ref={ref}
      className="grid max-w-md gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r = await action(fd);
          if (!r.ok) {
            setErrors([r.message, ...Object.values(r.fieldErrors ?? {}).flat()]);
            return void toast.error(r.message);
          }
          setErrors([]);
          ref.current?.reset();
          toast.success("Uploaded");
          router.refresh();
        });
      }}
    >
      <label className="text-sm font-medium" htmlFor="upload-file">
        File
      </label>
      <Input id="upload-file" name="file" type="file" accept={accept} required />
      {withAlt && (
        <>
          <label className="text-sm font-medium" htmlFor="upload-alt">
            Alt text (required)
          </label>
          <Input id="upload-alt" name="alt" required maxLength={300} defaultValue={defaultAlt} />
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
