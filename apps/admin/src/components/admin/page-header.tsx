import { SegmentedLinks } from "./layout/segmented";

/** The page header now lives with the other layout blocks; re-exported so pages migrate one at a time. */
export { PageHeader } from "./layout/page-header";

/** English | বাংলা as segmented links, so each language is its own URL. */
export function LocaleTabs({ href, current }: { href: string; current: "en" | "bn" }) {
  const sep = href.includes("?") ? "&" : "?";
  return (
    <SegmentedLinks
      label="Language"
      className="mb-4"
      current={current}
      items={[
        { value: "en", label: "English", href: `${href}${sep}lang=en`, lang: "en" },
        { value: "bn", label: "বাংলা", href: `${href}${sep}lang=bn`, lang: "bn" },
      ]}
    />
  );
}

export const langOf = (sp: Record<string, string | string[] | undefined>): "en" | "bn" =>
  sp.lang === "bn" ? "bn" : "en";

/** A short display string for any stored value. */
export function cell(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) return v.join(", ");
  const s = String(v);
  return s.length > 60 ? `${s.slice(0, 57)}…` : s;
}
