import { removeAvatar, uploadAvatar } from "@/server/admin/actions";
import { ACCEPT } from "@/lib/uploads";
import { ActionButton } from "./action-button";
import { UploadForm } from "./upload-form";

/**
 * The profile photo: shown at the top of the home page and used as the share
 * image (Open Graph) for every page without one of its own.
 */
export function AvatarPanel({ avatar }: { avatar: { url: string; alt: string } | null }) {
  return (
    <section
      aria-label="Profile photo"
      className="mb-6 grid max-w-3xl gap-4 rounded-lg border p-4 text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p>
          <span className="font-semibold">Profile photo</span> ·{" "}
          <span className="text-muted-foreground">
            {avatar
              ? "On the home page and in link previews"
              : "None yet: the home page shows no photo and link previews show no image"}
          </span>
        </p>
        {avatar && (
          <ActionButton action={removeAvatar} success="Profile photo removed">
            Remove
          </ActionButton>
        )}
      </div>
      {avatar && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatar.url}
          alt={avatar.alt}
          className="size-32 rounded-full border object-cover"
        />
      )}
      <p className="text-muted-foreground">
        A square photo of at least 600 × 600 px works best; link previews crop it.
      </p>
      {/* Remounts when the image changes, so the alt field shows the saved text. */}
      <UploadForm
        key={avatar?.url ?? "none"}
        action={uploadAvatar}
        accept={ACCEPT.image}
        withAlt
        defaultAlt={avatar?.alt ?? ""}
        label={avatar ? "Replace photo" : "Upload photo"}
      />
    </section>
  );
}
