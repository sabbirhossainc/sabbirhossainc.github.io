import { Button } from "@portfolio/ui/components/button";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { PageHeader } from "@/components/admin/page-header";
import { syncAllProjects } from "@/server/admin/actions";
import { githubToken, sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import { Page } from "@/components/admin/layout/page";

export const metadata = { title: "Import or add a project" };

export default async function ImportProject() {
  const api = sdk.admin((await requireOwner()).owner);
  const token = await githubToken();
  let repos: Awaited<ReturnType<typeof api.imports.listRepos>> = [];
  let problem = "";
  try {
    repos = await api.imports.listRepos(token);
  } catch (err) {
    problem = err instanceof Error ? err.message : "GitHub did not answer.";
  }
  const fresh = repos.filter((r) => !r.imported);
  const done = repos.filter((r) => r.imported);

  return (
    <Page width="narrow">
      <PageHeader
        title="Import or add a project"
        back={{ href: "/projects", label: "Projects" }}
        description={
          token
            ? "Your public repos, read with your GitHub sign-in. Only default scopes are used, so private repos never appear."
            : "Showing public repos without a sign-in token. Sign in with GitHub once to read them with your own rate limit."
        }
        actions={
          <>
            <ActionButton action={syncAllProjects} success="Sync finished">
              Sync all
            </ActionButton>
            <Button asChild>
              <Link href="/projects/new?manual=1">Add manually</Link>
            </Button>
          </>
        }
      />
      {problem && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          {problem}
        </p>
      )}
      <section aria-labelledby="new-h" className="mb-8">
        <h2 id="new-h" className="mb-2 font-medium">
          Not imported yet ({fresh.length})
        </h2>
        {fresh.length ? (
          <ul className="grid gap-2">
            {fresh.map((r) => (
              <li
                key={r.fullName}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">{r.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {[
                      r.language,
                      `★ ${r.stars}`,
                      `updated ${r.updatedAt.toISOString().slice(0, 10)}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {r.description && <p className="mt-1 text-sm">{r.description}</p>}
                </div>
                <Button asChild size="sm">
                  <Link href={`/projects/import/review?repo=${encodeURIComponent(r.fullName)}`}>
                    Review and import
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          !problem && (
            <p className="text-sm text-muted-foreground">Every public repo is imported.</p>
          )
        )}
      </section>
      {done.length > 0 && (
        <section aria-labelledby="done-h">
          <h2 id="done-h" className="mb-2 font-medium">
            Already imported ({done.length})
          </h2>
          <p className="text-sm text-muted-foreground">{done.map((r) => r.name).join(", ")}</p>
        </section>
      )}
    </Page>
  );
}
