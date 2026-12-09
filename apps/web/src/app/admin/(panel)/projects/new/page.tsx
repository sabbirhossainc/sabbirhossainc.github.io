import NewEntity from "../../[entity]/new/page";

export const metadata = { title: "New project" };

export default function NewProject(props: PageProps<"/admin/projects/new">) {
  return (
    <NewEntity params={Promise.resolve({ entity: "projects" })} searchParams={props.searchParams} />
  );
}
