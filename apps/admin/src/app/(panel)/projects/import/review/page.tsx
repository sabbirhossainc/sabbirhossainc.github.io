import { notFound } from "next/navigation";
import { ImportReview } from "@/components/admin/import-review";
import { PageHeader } from "@/components/admin/page-header";
import { importCoverImage, importProject } from "@/server/admin/actions";
import { ENTITIES, fieldsFor } from "@/server/admin/entities";
import { githubToken, sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import { Page } from "@/components/admin/layout/page";

export const metadata = { title: "Review import" };

export default async function ReviewImport(props: PageProps<"/projects/import/review">) {
  const sp = await props.searchParams;
  const repo = typeof sp.repo === "string" ? sp.repo : "";
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) notFound();
  const api = sdk.admin((await requireOwner()).owner);

  let preview: Awaited<ReturnType<typeof api.imports.preview>> | null = null;
  let problem = "";
  try {
    preview = await api.imports.preview(await githubToken(), repo);
  } catch (err) {
    problem = err instanceof Error ? err.message : "GitHub did not answer.";
  }

  return (
    <Page width="narrow">
      <PageHeader
        title={`Review ${repo}`}
        back={{ href: "/projects/import", label: "Import" }}
        description="Everything is pre-filled from the repo. Change what you like; fields you edit are locked, so the daily sync never overwrites them."
      />
      {preview ? (
        <ImportReview
          fields={fieldsFor(ENTITIES.projects).filter((f) => f.name !== "origin")}
          initial={preview.draft}
          images={preview.images}
          stack={preview.stack}
          title={preview.draft.title}
          copyImage={importCoverImage}
          save={importProject}
        />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
    </Page>
  );
}
