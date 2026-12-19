import { describe, expect, it } from "vitest";
import { ADMIN_NAV, DASHBOARD, paletteEntries } from "@/components/admin/nav-model";

/** Spec admin-shell, "Command palette": every page and every create action. */
const ENTITIES = [
  { key: "experience", singular: "experience entry" },
  { key: "projects", singular: "project" },
  { key: "testimonials", singular: "testimonial" },
  { key: "awards", singular: "award" },
];

describe("paletteEntries", () => {
  const groups = paletteEntries(ADMIN_NAV, ENTITIES);
  const all = groups.flatMap((g) => g.items);

  it("lists every nav page exactly once, Dashboard included", () => {
    const hrefs = [DASHBOARD.href, ...ADMIN_NAV.flatMap((g) => g.items.map((i) => i.href))];
    for (const href of hrefs)
      expect(
        all.filter((e) => e.href === href && !e.create),
        href,
      ).toHaveLength(1);
  });

  it("keeps one group per nav group, in order, then Create last", () => {
    const headings = groups.map((g) => g.heading);
    expect(headings.slice(1, -1)).toEqual(ADMIN_NAV.map((g) => g.label));
    expect(headings.at(-1)).toBe("Create");
  });

  it("offers New article and New project", () => {
    const create = groups.at(-1)!.items;
    expect(create.find((e) => e.label === "New article")?.href).toBe("/articles/new");
    expect(create.find((e) => e.label === "New project")?.href).toBe("/projects/new");
  });

  it("has one New <entity> per entity, with no duplicates", () => {
    const create = groups.at(-1)!.items;
    expect(create.find((e) => e.label === "New experience entry")?.href).toBe("/experience/new");
    expect(create.find((e) => e.label === "New testimonial")?.href).toBe("/testimonials/new");
    expect(create.filter((e) => e.label === "New project")).toHaveLength(1);
    expect(create).toHaveLength(ENTITIES.length + 1);
  });

  it("gives every entry a unique id", () => {
    expect(new Set(all.map((e) => e.id)).size).toBe(all.length);
  });
});
