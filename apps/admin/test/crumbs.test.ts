import { describe, expect, it } from "vitest";
import { crumbsFor } from "@/components/admin/nav-model";
import { ADMIN_NAV } from "@/components/admin/nav-model";

/** Spec admin-shell, "Top bar shows a breadcrumb". */
describe("crumbsFor", () => {
  it("shows only Dashboard on the root", () => {
    expect(crumbsFor("/")).toEqual([{ label: "Dashboard" }]);
  });

  it("is group then page for every nav link, with the page last and unlinked", () => {
    for (const g of ADMIN_NAV)
      for (const i of g.items)
        expect(crumbsFor(i.href), i.href).toEqual([{ label: g.label }, { label: i.label }]);
  });

  it("links the page and adds New on a create route", () => {
    expect(crumbsFor("/skills/new")).toEqual([
      { label: "About me" },
      { label: "Skills", href: "/skills" },
      { label: "New" },
    ]);
  });

  it("adds Edit on a record route, to be replaced by the record's name", () => {
    expect(crumbsFor("/projects/abc123")).toEqual([
      { label: "Work and writing" },
      { label: "Projects", href: "/projects" },
      { label: "Edit" },
    ]);
    expect(crumbsFor("/projects/abc123", "Photo Booth").at(-1)).toEqual({
      label: "Photo Booth",
    });
  });

  it("names the import review step", () => {
    expect(crumbsFor("/projects/import/review")).toEqual([
      { label: "Work and writing" },
      { label: "Import or add", href: "/projects/import" },
      { label: "Review" },
    ]);
  });

  it("returns nothing for an unknown path", () => {
    expect(crumbsFor("/nope")).toEqual([]);
  });
});
