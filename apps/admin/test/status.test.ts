import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StatusBadge, StatusCallout } from "@/components/admin/status";

type StatusBadgeProps = ComponentProps<typeof StatusBadge>;
type StatusCalloutProps = ComponentProps<typeof StatusCallout>;

/** Spec admin-appearance, "Status colours": status is never colour alone. */
describe("StatusBadge", () => {
  it("pairs the danger tone with its text and a dot", () => {
    const html = renderToStaticMarkup(
      createElement(StatusBadge, { tone: "danger" } as StatusBadgeProps, "Expired"),
    );
    expect(html).toContain('data-status="danger"');
    expect(html).toContain("Expired");
    expect(html).toContain("text-danger");
    expect(html).toMatch(/aria-hidden="true"/);
  });

  it("uses muted text for the neutral tone", () => {
    const html = renderToStaticMarkup(
      createElement(StatusBadge, { tone: "neutral" } as StatusBadgeProps, "Not connected"),
    );
    expect(html).toContain('data-status="neutral"');
    expect(html).toContain("text-muted-foreground");
  });
});

describe("StatusCallout", () => {
  it("is an alert in the warning colours", () => {
    const html = renderToStaticMarkup(
      createElement(StatusCallout, { tone: "warning" } as StatusCalloutProps, "Expires in 5 days."),
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain("bg-warning-bg");
    expect(html).toContain("Expires in 5 days.");
  });
});
