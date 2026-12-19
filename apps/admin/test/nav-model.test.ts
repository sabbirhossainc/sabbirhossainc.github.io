import { describe, expect, it } from "vitest";
import { activeHref, ADMIN_NAV, DASHBOARD, groupOf } from "@/components/admin/nav-model";

/** Spec admin-shell, "One nav item is current" and "Sidebar groups collapse". */
describe("activeHref", () => {
  it("marks Dashboard only on the root itself", () => {
    expect(activeHref("/")).toBe("/");
    expect(activeHref("/inbox")).toBe("/inbox");
  });

  it("picks the longest matching item on nested routes", () => {
    expect(activeHref("/projects/import/review")).toBe("/projects/import");
    expect(activeHref("/projects/abc123")).toBe("/projects");
  });

  it("keeps an entity's list current on its detail and new pages", () => {
    expect(activeHref("/skills/new")).toBe("/skills");
    expect(activeHref("/skill-groups/42")).toBe("/skill-groups");
  });

  it("does not match a sibling that only shares a prefix", () => {
    // /skill-groups must not light up /skills, nor the reverse.
    expect(activeHref("/skill-groups")).toBe("/skill-groups");
    expect(activeHref("/skillsets")).toBeUndefined();
  });

  it("returns nothing for an unknown path", () => {
    expect(activeHref("/nope")).toBeUndefined();
    expect(activeHref("/elsewhere")).toBeUndefined();
  });
});

describe("nav model", () => {
  it("keeps Dashboard out of the groups, as a top-level item", () => {
    expect(DASHBOARD.href).toBe("/");
    expect(ADMIN_NAV.flatMap((g) => g.items).some((i) => i.href === "/")).toBe(false);
  });

  it("gives every group a stable id and an icon", () => {
    for (const g of ADMIN_NAV) {
      expect(g.id).toMatch(/^[a-z-]+$/);
      expect(g.icon).toBeTruthy();
    }
    expect(new Set(ADMIN_NAV.map((g) => g.id)).size).toBe(ADMIN_NAV.length);
  });

  it("lists each link once", () => {
    const hrefs = ADMIN_NAV.flatMap((g) => g.items.map((i) => i.href));
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("finds the group that holds a page", () => {
    expect(groupOf("/skills")?.label).toBe("About me");
    expect(groupOf("/")).toBeUndefined();
  });
});
