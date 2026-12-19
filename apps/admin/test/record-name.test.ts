import { describe, expect, it } from "vitest";
import { recordName } from "@/components/admin/nav-model";

/** The record's name for the breadcrumb: the first readable label field. */
describe("recordName", () => {
  it("prefers title, then name, then other label fields", () => {
    expect(recordName({ title: "Photo Booth", name: "x" })).toBe("Photo Booth");
    expect(recordName({ name: "TypeScript" })).toBe("TypeScript");
    expect(recordName({ company: "Acme", role: "Engineer" })).toBe("Acme");
    expect(recordName({ institution: "BUET" })).toBe("BUET");
  });

  it("skips empty or non-text values", () => {
    expect(recordName({ title: "  ", name: 42, label: "Talk" })).toBe("Talk");
    expect(recordName({ id: "abc" })).toBeUndefined();
  });
});
