import Link from "next/link";

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-6 grid gap-2">
      {back && (
        <Link href={back.href} className="text-sm text-muted-foreground hover:underline">
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-semibold">{title}</h1>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {description && <p className="max-w-prose text-sm text-muted-foreground">{description}</p>}
    </header>
  );
}

/** English | বাংলা tabs as links, so each language is its own URL. */
export function LocaleTabs({ href, current }: { href: string; current: "en" | "bn" }) {
  const sep = href.includes("?") ? "&" : "?";
  return (
    <nav aria-label="Language" className="mb-4 inline-flex rounded-lg border p-0.5 text-sm">
      {(
        [
          ["en", "English"],
          ["bn", "বাংলা"],
        ] as const
      ).map(([l, label]) => (
        <Link
          key={l}
          href={`${href}${sep}lang=${l}`}
          aria-current={l === current ? "page" : undefined}
          lang={l}
          className="rounded-md px-3 py-1 aria-[current=page]:bg-muted aria-[current=page]:font-semibold"
        >
          {label}
        </Link>
      ))}
    </nav>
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
