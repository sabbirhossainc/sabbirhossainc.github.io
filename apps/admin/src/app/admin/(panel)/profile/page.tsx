import { ProfileInput } from "@/server/admin/sdk";
import { AvatarPanel } from "@/components/admin/avatar-panel";
import { EntityForm } from "@/components/admin/entity-form";
import { LocaleTabs, langOf, PageHeader } from "@/components/admin/page-header";
import { UploadForm } from "@/components/admin/upload-form";
import { ACCEPT } from "@/lib/uploads";
import { saveProfile, uploadResume } from "@/server/admin/actions";
import { fieldsFromSchema } from "@/server/admin/form-spec";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Profile and résumé" };

export default async function Profile(props: PageProps<"/admin/profile">) {
  const lang = langOf(await props.searchParams);
  const api = sdk.admin((await requireOwner()).owner);
  const [profile, resume] = await Promise.all([
    sdk.public.profile.get(lang),
    api.settings.get("resume"),
  ]);
  const [avatar] = profile.avatarId ? await sdk.public.media.byIds([profile.avatarId]) : [];
  const fields = fieldsFromSchema(ProfileInput, {
    bioMd: { label: "About", kind: "markdown" },
    knownFor: { label: "Known for", help: "Up to five facts, one per line" },
    openToWork: { label: "Open to opportunities" },
  });
  return (
    <>
      <PageHeader title="Profile and résumé" />
      <AvatarPanel avatar={avatar ? { url: avatar.url, alt: avatar.alt } : null} />
      <LocaleTabs href="/admin/profile" current={lang} />
      <EntityForm
        key={lang}
        fields={fields}
        initial={{ ...profile }}
        action={saveProfile.bind(null, lang)}
      />
      <section className="mt-10 grid gap-3" aria-labelledby="resume-h">
        <h2 id="resume-h" className="font-semibold">
          Résumé (public PDF)
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">
          Served at{" "}
          <a className="underline" href="/pdf/sabbir_hossain_resume.pdf">
            /pdf/sabbir_hossain_resume.pdf
          </a>
          . A phone number and an email address in the file are fine; it needs selectable text.
          {resume?.mediaId
            ? ` Current: version ${resume.version}, ${resume.updatedOn ?? ""}.`
            : " No file yet."}
        </p>
        <UploadForm action={uploadResume} accept={ACCEPT.pdf} label="Upload résumé" />
      </section>
    </>
  );
}
