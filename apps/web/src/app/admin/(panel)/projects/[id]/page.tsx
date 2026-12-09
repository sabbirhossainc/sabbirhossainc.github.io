import EditEntity from "../../[entity]/[id]/page";

export const metadata = { title: "Edit project" };

export default async function EditProject(props: PageProps<"/admin/projects/[id]">) {
  const { id } = await props.params;
  return (
    <EditEntity
      params={Promise.resolve({ entity: "projects", id })}
      searchParams={props.searchParams}
    />
  );
}
