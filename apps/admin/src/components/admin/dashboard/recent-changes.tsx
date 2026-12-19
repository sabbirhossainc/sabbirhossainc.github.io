import { Timeline } from "@/components/admin/layout/rail";

/** The rail's list of recent audit entries, or one muted sentence when there are none. */
export function RecentChangesList({
  items,
}: {
  items: { id: string; at: Date; action: string }[];
}) {
  if (!items.length) return <p className="text-sm text-muted-foreground">No changes yet.</p>;
  return <Timeline items={items.map((a) => ({ id: a.id, at: a.at, label: a.action }))} />;
}
