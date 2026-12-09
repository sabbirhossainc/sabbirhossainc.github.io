import { Button } from "@portfolio/ui/components/button";
import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Import or add a project" };

export default async function ImportProject() {
  await requireOwner();
  return (
    <>
      <PageHeader
        title="Import or add a project"
        back={{ href: "/admin/projects", label: "Projects" }}
      />
      <div className="grid max-w-3xl gap-6 md:grid-cols-2">
        <section className="grid content-start gap-2 rounded-lg border p-4">
          <h2 className="font-semibold">From GitHub</h2>
          <p className="text-sm text-muted-foreground">
            Pick one of your public repos and review a pre-filled form. The repo list, sync and
            deploy status arrive with the GitHub import phase.
          </p>
          <Button variant="outline" disabled>
            Choose a repo
          </Button>
        </section>
        <section className="grid content-start gap-2 rounded-lg border p-4">
          <h2 className="font-semibold">Add manually</h2>
          <p className="text-sm text-muted-foreground">
            For private repos (such as Commerzoo) and work without a repo. The card shows “Private
            repo” and no GitHub link when that box is ticked.
          </p>
          <Button asChild>
            <Link href="/admin/projects/new?manual=1">Add manually</Link>
          </Button>
        </section>
      </div>
    </>
  );
}
