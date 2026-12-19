"use client";

import type { ActionResult } from "@portfolio/contracts";
import { Button } from "@portfolio/ui/components/button";
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical } from "lucide-react";
import { EmptyState } from "./layout/states";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { notifyFailure, safeAction } from "@/lib/notify";
import { reorderList, setVisible } from "@/server/admin/actions";

export interface ListRow {
  id: string;
  visible: boolean;
  cells: string[];
  href?: string;
  /** Extra note under the first cell, e.g. "English fallback". */
  note?: string;
}

/**
 * The eye toggle and drag handle behind every admin list (b7i). Dragging and
 * the arrow buttons both reorder; the arrows are the keyboard path.
 */
export function SortableList({
  list,
  rows: initial,
  headers,
  sortable = true,
  caption,
  empty,
  codeColumns = [],
}: {
  list: string;
  rows: ListRow[];
  headers: string[];
  sortable?: boolean;
  caption: string;
  /** Shown in place of the table when there are no rows (spec admin-shell: empty states). */
  empty?: React.ReactNode;
  /** Indexes of columns holding machine values (keys, slugs), set in mono. */
  codeColumns?: number[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [drag, setDrag] = useState<number | null>(null);
  const [, start] = useTransition();

  const run = (fn: () => Promise<ActionResult<null>>, undo: ListRow[]) =>
    start(async () => {
      const r = await safeAction(fn);
      if (!r.ok) {
        setRows(undo);
        notifyFailure(r);
      } else router.refresh();
    });

  const toggle = (i: number) => {
    const before = rows;
    const row = rows[i]!;
    setRows(rows.map((r, j) => (j === i ? { ...r, visible: !r.visible } : r)));
    run(() => setVisible(list, row.id, !row.visible), before);
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= rows.length || from === to) return;
    const before = rows;
    const next = [...rows];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it!);
    setRows(next);
    run(
      () =>
        reorderList(
          list,
          next.map((r) => r.id),
        ),
      before,
    );
  };

  if (!rows.length) return empty ?? <EmptyState title="Nothing here yet" />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            {sortable && (
              <th scope="col" className="w-24 py-2 font-medium">
                Order
              </th>
            )}
            <th scope="col" className="w-16 py-2 pr-3 font-medium">
              Shown
            </th>
            {headers.map((h) => (
              <th key={h} scope="col" className="py-2 pr-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={r.id}
              data-testid="admin-row"
              data-id={r.id}
              className={`border-b ${r.visible ? "" : "opacity-55"} ${drag === i ? "bg-muted" : ""}`}
              draggable={sortable}
              onDragStart={() => setDrag(i)}
              onDragOver={(e) => sortable && e.preventDefault()}
              onDrop={() => {
                if (drag !== null) move(drag, i);
                setDrag(null);
              }}
              onDragEnd={() => setDrag(null)}
            >
              {sortable && (
                <td className="py-1.5">
                  <span className="flex items-center gap-0.5">
                    <GripVertical
                      aria-hidden
                      className="size-4 cursor-grab text-muted-foreground"
                    />
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      aria-label="Move up"
                      disabled={i === 0}
                      onClick={() => move(i, i - 1)}
                    >
                      <ArrowUp />
                    </Button>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      aria-label="Move down"
                      disabled={i === rows.length - 1}
                      onClick={() => move(i, i + 1)}
                    >
                      <ArrowDown />
                    </Button>
                  </span>
                </td>
              )}
              <td className="py-1.5">
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-pressed={r.visible}
                  aria-label={`${r.visible ? "Hide" : "Show"} ${r.cells[0] ?? "item"}`}
                  onClick={() => toggle(i)}
                >
                  {r.visible ? <Eye /> : <EyeOff />}
                </Button>
              </td>
              {r.cells.map((c, j) => (
                <td key={j} className="py-1.5 pr-3 align-middle">
                  {j === 0 && r.href ? (
                    <Link href={r.href} className="font-medium underline-offset-4 hover:underline">
                      {c || "(untitled)"}
                    </Link>
                  ) : codeColumns.includes(j) && c && c !== "—" ? (
                    <code>{c}</code>
                  ) : (
                    c
                  )}
                  {j === 0 && r.note && (
                    <span className="ml-2 text-xs text-muted-foreground">{r.note}</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
