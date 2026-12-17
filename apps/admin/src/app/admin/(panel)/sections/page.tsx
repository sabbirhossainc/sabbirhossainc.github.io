import { PageHeader } from "@/components/admin/page-header";
import { SortableList } from "@/components/admin/sortable-list";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Sections" };

export default async function Sections() {
  const api = sdk.admin((await requireOwner()).owner);
  const rows = await api.sections.list("/");
  return (
    <>
      <PageHeader
        title="Home sections"
        description="Show, hide and reorder the home page's sections. Growth sections also need their page flag."
      />
      <SortableList
        key={rows.map((r) => `${r.key}${r.visible}`).join()}
        list="section"
        caption="Home sections"
        headers={["Section", "Title override"]}
        rows={rows.map((r) => ({
          id: r.key,
          visible: r.visible,
          cells: [r.key.replace("home.", ""), r.titleOverride ?? "—"],
        }))}
      />
    </>
  );
}
