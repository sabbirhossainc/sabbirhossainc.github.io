import { describe, expect, it } from "vitest";
import { ok, SDK_VERSION } from "./index";

describe("portfolio-sdk", () => {
  it("exposes a version", () => {
    expect(SDK_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("wraps data in an ok result", () => {
    expect(ok(42)).toEqual({ ok: true, data: 42 });
  });
});
