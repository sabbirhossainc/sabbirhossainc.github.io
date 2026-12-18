"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav({
  groups,
}: {
  groups: { group: string; items: { href: string; label: string }[] }[];
}) {
  const path = usePathname();
  const active = (href: string) =>
    href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`);
  // The longest matching href wins, so /admin/projects/import doesn't light up Projects too.
  const best = groups
    .flatMap((g) => g.items)
    .filter((i) => active(i.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav aria-label="Admin" className="grid gap-4 text-sm">
      {groups.map((g) => (
        <div key={g.group} className="grid gap-0.5">
          <p className="px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {g.group}
          </p>
          {g.items.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              aria-current={i.href === best ? "page" : undefined}
              className="rounded-md px-2 py-1.5 hover:bg-muted aria-[current=page]:bg-muted aria-[current=page]:font-semibold"
            >
              {i.label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
