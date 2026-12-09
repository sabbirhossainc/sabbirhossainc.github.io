import "server-only";
import type { ThemePages } from "@portfolio/contracts/theme";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ComponentProps } from "react";
import type { Flagged } from "@/server/loaders/growth";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "./active";
import { themes } from "./registry";

type VmPage = Exclude<keyof ThemePages, "Contact">;
type VmOf<K extends VmPage> = ComponentProps<ThemePages[K]>["vm"];

/** Metadata for a flagged page; the coming-soon stand-in is noindex. */
export function flaggedMetadata(
  r: Flagged<{ seo: Parameters<typeof toMetadata>[0] }> | null,
): Metadata {
  return r ? toMetadata(r.vm.seo) : {};
}

/** Renders a flagged page: 404 when hidden, the coming-soon page, or the page itself. */
export function renderFlagged<K extends VmPage>(key: K, r: Flagged<VmOf<K>> | null) {
  if (!r) notFound();
  if (r.kind === "coming_soon")
    return themes.render(activeTheme(r.vm.site), "ComingSoon", { vm: r.vm });
  return themes.render(activeTheme(r.vm.site), key, { vm: r.vm } as never);
}
