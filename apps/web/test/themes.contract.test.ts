import { CONTRACTS_MAJOR } from "@portfolio/contracts";
import { describe, expect, it } from "vitest";
import { themes } from "../src/themes/registry";

/**
 * Runtime half of the theme contract check (D62). The type half is
 * `pnpm typecheck`, which fails if a registered theme stops satisfying
 * `Theme`. Here: each registered theme declares the contract major the app
 * ships, and the default theme (the fallback) covers every page and layout.
 */
describe("registered themes", () => {
  it("lists at least the default theme", () => {
    expect(themes.ids()).toContain("default");
  });

  it.each(themes.ids())("%s targets the shipped contracts major", (id) => {
    expect(themes.get(id).contracts).toBe(CONTRACTS_MAJOR);
  });

  it("an unknown theme id falls back to the default", () => {
    expect(themes.get("no-such-theme").id).toBe("default");
    expect(themes.get(null).id).toBe("default");
  });

  it("the default theme provides layouts, pages and sections", () => {
    const t = themes.get("default");
    expect(t.Layout).toBeTypeOf("function");
    expect(t.HomeLayout).toBeTypeOf("function");
    expect(Object.keys(t.pages).length).toBeGreaterThan(10);
    expect(Object.keys(t.sections).length).toBeGreaterThan(10);
  });

  it("registering a theme for another contracts major is refused", () => {
    const t = themes.get("default");
    expect(() => themes.register({ ...t, id: "future", contracts: 2 as never })).toThrow(
      /contracts 2/,
    );
  });
});
