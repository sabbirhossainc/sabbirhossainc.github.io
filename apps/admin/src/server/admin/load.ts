import "server-only";
import type { AdminApi, Locale } from "@portfolio/portfolio-sdk";
import { notFound } from "next/navigation";
import { type AdminEntity, ENTITIES, entityApi, isEntityKey } from "./entities";

export function entityOr404(key: string): AdminEntity {
  if (!isEntityKey(key)) notFound();
  return ENTITIES[key];
}

/** Options for reference fields (a skill's group, a lesson's course). */
export async function referencesFor(api: AdminApi, e: AdminEntity, l: Locale) {
  if (!e.parent) return {};
  const parent = ENTITIES[e.parent.entity as keyof typeof ENTITIES];
  const rows = await entityApi(api, parent).list(l);
  return {
    [e.parent.field]: rows.map((r) => ({
      value: r.id,
      label: String(r.name ?? r.title ?? r.id),
    })),
  };
}
