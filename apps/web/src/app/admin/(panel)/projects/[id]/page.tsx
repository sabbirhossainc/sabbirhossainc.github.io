import { ProjectSyncPanel } from "@/components/admin/project-sync-panel";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import EditEntity from "../../[entity]/[id]/page";

export const metadata = { title: "Edit project" };

export default async function EditProject(props: PageProps<"/admin/projects/[id]">) {
  const { id } = await props.params;
  const api = sdk.admin((await requireOwner()).owner);
  const p = await api.projects.get(id, "en").catch(() => null);
  return (
    <>
      {p && <ProjectSyncPanel {...p} />}
      <EditEntity
        params={Promise.resolve({ entity: "projects", id })}
        searchParams={props.searchParams}
      />
    </>
  );
}
