import EntityList from "../[entity]/page";

export const metadata = { title: "Projects" };

/** /admin/projects has a static child (import), so it re-uses the generic list here. */
export default function Projects(props: PageProps<"/admin/projects">) {
  return (
    <EntityList
      params={Promise.resolve({ entity: "projects" })}
      searchParams={props.searchParams}
    />
  );
}
