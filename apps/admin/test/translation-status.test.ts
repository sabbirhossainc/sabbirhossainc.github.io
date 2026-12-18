import { describe, expect, it } from "vitest";

describe("translation status", () => {
  const at = (ms: number) => ({ id: "x", locale: "en", updatedAt: new Date(ms) });
  it("is missing, review, done or outdated", async () => {
    const { statusOf } = await import("@/server/admin/translation-status");
    expect(statusOf(at(0), undefined, null)).toBe("missing");
    expect(statusOf(at(0), at(10), null)).toBe("review");
    expect(statusOf(at(0), at(10), 99)).toBe("done");
    expect(statusOf(at(120_000), at(10), 99)).toBe("outdated");
  });
});
