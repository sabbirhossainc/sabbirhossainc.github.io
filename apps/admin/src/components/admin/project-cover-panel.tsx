import { removeProjectCover, uploadProjectCover } from "@/server/admin/actions";
import { ACCEPT } from "@/lib/uploads";
import { ActionButton } from "./action-button";
import { UploadForm } from "./upload-form";

/** The image on the project's card: shows the current one, uploads or removes it. */
export function ProjectCoverPanel({
  id,
  cover,
}: {
  id: string;
  cover: { url: string; alt: string } | null;
}) {
  return (
    <section
      aria-label="Card image"
      className="mb-6 grid max-w-3xl gap-4 rounded-lg border p-4 text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p>
          <span className="font-semibold">Card image</span> ·{" "}
          <span className="text-muted-foreground">
            {cover ? "Shown on the project card" : "None yet: the card shows the title"}
          </span>
        </p>
        {cover && (
          <ActionButton action={removeProjectCover.bind(null, id)} success="Card image removed">
            Remove
          </ActionButton>
        )}
      </div>
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cover.url}
          alt={cover.alt}
          className="aspect-[16/9] w-full max-w-sm rounded-md border object-cover object-top"
        />
      )}
      {/* Remounts when the image changes, so the alt field shows the saved text. */}
      <UploadForm
        key={cover?.url ?? "none"}
        action={uploadProjectCover.bind(null, id)}
        accept={ACCEPT.image}
        withAlt
        defaultAlt={cover?.alt ?? ""}
        label={cover ? "Replace image" : "Upload image"}
      />
    </section>
  );
}
