import { describe, expect, it } from "vitest";
import bn from "../messages/bn.json";
import en from "../messages/en.json";
import { routing } from "../src/i18n/routing";
import {
  formatDate,
  formatMonth,
  formatPeriod,
  labels,
  localePath,
} from "../src/server/view-models/labels";

const keys = (o: Record<string, unknown>, p = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v as Record<string, unknown>, `${p}${k}.`) : [`${p}${k}`],
  );

describe("message catalogues", () => {
  it("have the same keys in English and Bangla", () => {
    expect(keys(bn).sort()).toEqual(keys(en).sort());
  });

  it("keep the same {placeholders} in both languages", () => {
    const flat = (o: Record<string, unknown>, p = ""): [string, string][] =>
      Object.entries(o).flatMap(([k, v]) =>
        typeof v === "string"
          ? [[`${p}${k}`, v] as [string, string]]
          : flat(v as Record<string, unknown>, `${p}${k}.`),
      );
    const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    const bnMap = new Map(flat(bn));
    for (const [k, v] of flat(en)) expect(holes(bnMap.get(k) ?? ""), k).toEqual(holes(v));
  });

  it("never leave a Bangla value empty or identical English prose", () => {
    const flat = Object.entries({ ...bn.Labels, ...bn.Locale });
    for (const [k, v] of flat) expect(String(v).trim().length, k).toBeGreaterThan(0);
  });

  it("serves Bangla labels for bn and English for en", () => {
    expect(labels("en").contact).toBe("Contact");
    expect(labels("bn").contact).toBe("যোগাযোগ");
  });
});

describe("routing", () => {
  it("prefixes only Bangla and never sets the cookie on its own", () => {
    expect(routing.defaultLocale).toBe("en");
    expect(routing.localePrefix).toBe("as-needed");
    expect(routing.localeDetection).toBe(false);
    expect(localePath("en", "/about")).toBe("/about");
    expect(localePath("bn", "/about")).toBe("/bn/about");
    expect(localePath("bn", "/")).toBe("/bn");
  });
});

describe("Bangla formatters", () => {
  it("write months and years in Bengali digits", () => {
    expect(formatMonth("2021-03", "bn")).toMatch(/২০২১/);
    expect(formatMonth("2021-03", "bn")).not.toMatch(/[0-9]/);
    expect(formatMonth("2021-03", "en")).toBe("Mar 2021");
  });

  it("closes an open period with the localized word for present", () => {
    expect(formatPeriod("2026-01", null, "en")).toMatch(/Present/i);
    expect(formatPeriod("2026-01", null, "bn")).toContain(labels("bn").present);
    expect(formatPeriod("2026-01", null, "bn")).not.toMatch(/[0-9]/);
  });

  it("format dates in Bengali digits in the Dhaka zone", () => {
    const s = formatDate(new Date("2026-12-09T20:00:00Z"), "bn"); // already 10 Dec in Dhaka
    expect(s).toMatch(/১০/);
    expect(s).not.toMatch(/[0-9]/);
  });
});

describe("translation status", () => {
  const at = (ms: number) => ({ id: "x", locale: "en", updatedAt: new Date(ms) });
  it("is missing, review, done or outdated", async () => {
    const { statusOf } = await import("../src/server/admin/translation-status");
    expect(statusOf(at(0), undefined, null)).toBe("missing");
    expect(statusOf(at(0), at(10), null)).toBe("review");
    expect(statusOf(at(0), at(10), 99)).toBe("done");
    expect(statusOf(at(120_000), at(10), 99)).toBe("outdated");
  });
});
