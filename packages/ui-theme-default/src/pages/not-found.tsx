import type { NotFoundVM } from "@portfolio/contracts";
import Link from "next/link";
import { PageFrame } from "../primitives/page";
import { ui } from "../strings";

export function NotFoundPage({ vm }: { vm: NotFoundVM }) {
  const t = ui(vm.site.locale);
  return (
    <PageFrame title={t.notFound} lede={t.notFoundLede}>
      <ul className="flex flex-wrap gap-4">
        {vm.links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-primary hover:underline">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </PageFrame>
  );
}
