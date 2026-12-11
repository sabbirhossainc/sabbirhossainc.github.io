"use client";

import type { ActionResult } from "@portfolio/contracts";
import { Button } from "@portfolio/ui/components/button";
import { useState, useTransition } from "react";
import { notifyFailure, notifySuccess, safeAction } from "@/lib/notify";
import type { FieldSpec } from "@/server/admin/form-spec";
import { EntityForm } from "./entity-form";

type Values = Record<string, unknown>;

/**
 * The review step of the GitHub import: the project form pre-filled from the
 * repo, plus candidate cover images. Picking one copies it into media storage
 * (never hot-linked); the media id travels with the form on save.
 */
export function ImportReview({
  fields,
  initial,
  images,
  stack,
  title,
  copyImage,
  save,
}: {
  fields: FieldSpec[];
  initial: Values;
  images: string[];
  stack: string[];
  title: string;
  copyImage: (url: string, alt: string) => Promise<ActionResult<{ mediaId: string }>>;
  save: (values: Values) => Promise<ActionResult<{ id: string }>>;
}) {
  const [cover, setCover] = useState<{ mediaId: string; url: string } | null>(null);
  const [alt, setAlt] = useState(`Screenshot of ${title}`);
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState<Set<string>>(new Set());

  const choose = (url: string) =>
    start(async () => {
      const r = await safeAction(() => copyImage(url, alt));
      if (r.ok) {
        setCover({ mediaId: r.data.mediaId, url });
        notifySuccess("Image copied to your media library");
      } else notifyFailure(r);
    });

  return (
    <div className="grid max-w-3xl gap-8">
      {stack.length > 0 && (
        <section aria-labelledby="stack-h" className="grid gap-2">
          <h2 id="stack-h" className="font-semibold">
            Found in the repo
          </h2>
          <p className="text-sm text-muted-foreground">
            Languages, topics and dependencies. Add the ones worth showing as skill chips on the
            project after saving.
          </p>
          <ul className="flex flex-wrap gap-1.5 text-xs">
            {stack.slice(0, 30).map((s) => (
              <li key={s} className="rounded-full border px-2 py-0.5">
                {s}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="img-h" className="grid gap-3">
        <h2 id="img-h" className="font-semibold">
          Cover image
        </h2>
        <label className="grid gap-1 text-sm">
          Alt text for the cover (required)
          <input
            value={alt}
            onChange={(e) => setAlt(e.target.value)}
            className="h-8 rounded-lg border border-input bg-background px-2 text-sm"
          />
        </label>
        {cover && (
          <p className="text-sm" role="status">
            Cover set from <span className="break-all">{cover.url}</span>
          </p>
        )}
        {images.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images
              .filter((u) => !failed.has(u))
              .map((u) => (
                <li key={u} className="grid gap-1.5 rounded-lg border p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- remote preview only; the chosen image is copied to media */}
                  <img
                    src={u}
                    alt=""
                    loading="lazy"
                    className="aspect-video w-full rounded object-cover"
                    onError={() => setFailed((s) => new Set(s).add(u))}
                  />
                  <Button
                    type="button"
                    size="xs"
                    variant={cover?.url === u ? "default" : "outline"}
                    disabled={pending || !alt.trim()}
                    onClick={() => choose(u)}
                  >
                    {cover?.url === u ? "Chosen" : "Use as cover"}
                  </Button>
                </li>
              ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No images found in the README.</p>
        )}
      </section>

      <section aria-labelledby="form-h" className="grid gap-3">
        <h2 id="form-h" className="font-semibold">
          Project details
        </h2>
        <EntityForm
          fields={fields}
          initial={initial}
          action={(v) => save(cover ? { ...v, coverId: cover.mediaId } : v)}
          after="/admin/projects/{id}"
          submitLabel="Import project"
        />
      </section>
    </div>
  );
}
