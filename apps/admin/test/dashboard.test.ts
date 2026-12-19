import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RecentChangesList } from "@/components/admin/dashboard/recent-changes";
import { fillDays, parsePeriod, summarise } from "@/server/admin/dashboard";

/** Spec admin-dashboard: headline period, text alternative, empty rail. */
describe("parsePeriod", () => {
  it("defaults to 7 and accepts only 7 or 30", () => {
    expect(parsePeriod(undefined)).toBe(7);
    expect(parsePeriod("30")).toBe(30);
    expect(parsePeriod("7")).toBe(7);
    expect(parsePeriod(["30", "7"])).toBe(30);
    for (const bad of ["14", "", "abc", "30.5", "-7"]) expect(parsePeriod(bad)).toBe(7);
  });
});

describe("fillDays", () => {
  const end = new Date("2026-12-19T15:00:00Z");

  it("gives one point per day ending today, zero where there was no traffic", () => {
    const days = fillDays([{ t: "2026-12-17", visitors: 4 }], end, 7);
    expect(days.map((d) => d.t)).toEqual([
      "2026-12-13",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
    ]);
    expect(days.map((d) => d.visitors)).toEqual([0, 0, 0, 0, 4, 0, 0]);
  });

  it("drops points outside the window", () => {
    const days = fillDays([{ t: "2026-11-01", visitors: 9 }], end, 7);
    expect(days.every((d) => d.visitors === 0)).toBe(true);
  });
});

describe("summarise", () => {
  const series = [
    { t: "2026-12-15", visitors: 20 },
    { t: "2026-12-16", visitors: 81 },
    { t: "2026-12-17", visitors: 30 },
  ];

  it("reads total, busiest day and an upward change", () => {
    const s = summarise({ series, total: 112, previousTotal: 100, days: 7 });
    expect(s.total).toBe(112);
    expect(s.busiest).toEqual({ t: "2026-12-16", visitors: 81 });
    expect(s.change).toEqual({ direction: "up", percent: 12 });
    expect(s.text).toBe(
      "112 visitors in 7 days, busiest Dec 16 with 81, up 12% on the previous 7 days.",
    );
  });

  it("reads a downward change", () => {
    const s = summarise({ series, total: 75, previousTotal: 100, days: 30 });
    expect(s.change).toEqual({ direction: "down", percent: 25 });
    expect(s.text).toMatch(/, down 25% on the previous 30 days\.$/);
  });

  it("reads a flat change, rounding under half a percent to flat", () => {
    const s = summarise({ series, total: 1002, previousTotal: 1000, days: 7 });
    expect(s.change).toEqual({ direction: "flat", percent: 0 });
    expect(s.text).toMatch(/, the same as the previous 7 days\.$/);
  });

  it("leaves out the change when there is nothing to compare with", () => {
    const s = summarise({ series, total: 112, previousTotal: 0, days: 7 });
    expect(s.change).toBeNull();
    expect(s.text).toBe("112 visitors in 7 days, busiest Dec 16 with 81.");
  });

  it("says so plainly for an empty series", () => {
    const s = summarise({ series: [], total: 0, previousTotal: 40, days: 7 });
    expect(s.busiest).toBeNull();
    expect(s.text).toBe("No visitors in 7 days, down 100% on the previous 7 days.");
  });

  it("uses the singular for one visitor", () => {
    const s = summarise({
      series: [{ t: "2026-12-16", visitors: 1 }],
      total: 1,
      previousTotal: 0,
      days: 7,
    });
    expect(s.text).toBe("1 visitor in 7 days, busiest Dec 16 with 1.");
  });
});

describe("RecentChangesList", () => {
  it("shows one muted sentence when the audit log is empty", () => {
    const html = renderToStaticMarkup(createElement(RecentChangesList, { items: [] }));
    expect(html).toContain("No changes yet.");
    expect(html).not.toContain("<ol");
  });

  it("lists entries as a timeline with the time", () => {
    const html = renderToStaticMarkup(
      createElement(RecentChangesList, {
        items: [{ id: "a", at: new Date("2026-12-19T15:40:00Z"), action: "project.update" }],
      }),
    );
    expect(html).toContain("<ol");
    expect(html).toContain("project.update");
    expect(html).toContain('dateTime="2026-12-19T15:40:00.000Z"');
  });
});
