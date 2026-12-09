import type { NotFoundVM } from "@portfolio/contracts";
import Link from "next/link";
import { PageFrame } from "../primitives/page";

export function NotFoundPage({ vm }: { vm: NotFoundVM }) {
  return (
    <PageFrame title="Page not found" lede="That page doesn't exist, or it isn't public yet.">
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
