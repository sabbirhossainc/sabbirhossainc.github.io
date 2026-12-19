import { AltEditor } from "@/components/admin/alt-editor";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { UploadForm } from "@/components/admin/upload-form";
import { ACCEPT } from "@/lib/uploads";
import { deleteMedia, uploadMedia } from "@/server/admin/actions";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import { Page } from "@/components/admin/layout/page";
import { EmptyState } from "@/components/admin/layout/states";

export const metadata = { title: "Media" };

export default async function Media() {
  const api = sdk.admin((await requireOwner()).owner);
  const page = await api.media.list({ limit: 100 });
  return (
    <Page width="wide">
      <PageHeader
        title="Media"
        count={page.total}
        description="Images and PDFs. Alt text is required on every file."
      />
      <UploadForm action={uploadMedia} accept={ACCEPT.media} withAlt />
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {page.items.map((m) => (
          <li key={m.id} className="grid gap-2 rounded-md bg-card p-3 ring-1 ring-line">
            {m.mime.startsWith("image/") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.url} alt={m.alt} className="aspect-video w-full rounded object-cover" />
            ) : (
              <a href={m.url} className="text-sm underline">
                {m.mime}
              </a>
            )}
            <p className="text-xs text-muted-foreground">{Math.round(m.bytes / 1024)} KB</p>
            <AltEditor id={m.id} alt={m.alt} />
            <ConfirmButton label="Delete" action={deleteMedia.bind(null, m.id)} />
          </li>
        ))}
      </ul>
      {!page.items.length && (
        <div className="mt-8">
          <EmptyState title="No files yet">
            Images and PDFs you upload above appear here, ready to pick in any form.
          </EmptyState>
        </div>
      )}
    </Page>
  );
}
