import { ProjectCoverPanel } from "@/components/admin/project-cover-panel";
import { ProjectSyncPanel } from "@/components/admin/project-sync-panel";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import EditEntity from "../../[entity]/[id]/page";
import { Page } from "@/components/admin/layout/page";

export const metadata = { title: "Edit project" };

export default async function EditProject(props: PageProps<"/projects/[id]">) {
  const { id } = await props.params;
  const api = sdk.admin((await requireOwner()).owner);
  const p = await api.projects.get(id, "en").catch(() => null);
  const [m] = p?.coverId ? await sdk.public.media.byIds([p.coverId]) : [];
  return (
    <>
      <EditEntity
        params={Promise.resolve({ entity: "projects", id })}
        searchParams={props.searchParams}
      />
      {p && (
        // After the form, so the page opens with its header (spec admin-shell).
        <Page width="narrow" className="mt-10">
          <ProjectSyncPanel {...p} />
          <ProjectCoverPanel id={id} cover={m ? { url: m.url, alt: m.alt } : null} />
        </Page>
      )}
    </>
  );
}
