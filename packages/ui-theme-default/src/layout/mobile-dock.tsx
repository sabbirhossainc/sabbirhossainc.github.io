"use client";

import type { NavVM, SiteSettingsVM } from "@portfolio/contracts";
import {
  Award,
  BookOpen,
  Briefcase,
  FileText,
  FolderGit2,
  Home,
  Mail,
  Megaphone,
  Mic,
  Newspaper,
  User,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath } from "../primitives/paths";
import { ThemeToggle } from "./theme-toggle";
import { Dock, DockIcon } from "@portfolio/ui/components/dock";
import { Separator } from "@portfolio/ui/components/separator";
import { cn } from "@portfolio/ui/lib/utils";
import { ui } from "../strings";

const ICONS: Record<string, LucideIcon> = {
  home: Home,
  about: User,
  blog: FileText,
  projects: FolderGit2,
  contact: Mail,
  articles: Newspaper,
  talks: Mic,
  courses: BookOpen,
  community: Users,
  awards: Award,
  press: Megaphone,
  uses: Wrench,
  experience: Briefcase,
};

/** Bottom Dock below 1024px: home, live primary pages, theme. "More" pages stay in the footer menu later. */
export function MobileDock({ site, nav }: { site: SiteSettingsVM; nav: NavVM }) {
  const path = usePathname();
  const home = localePath(site.locale, "/");
  const t = ui(site.locale);
  const items = [{ key: "home", label: t.home, href: home, preview: false }, ...nav.primary];
  return (
    <nav
      aria-label={t.mainNav}
      className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 lg:hidden"
    >
      <Dock
        disableMagnification
        iconSize={40}
        className="mt-0 h-14 bg-background/85 shadow-md supports-[backdrop-filter]:bg-background/70"
      >
        {items.map((item) => {
          const Icon = ICONS[item.key] ?? FileText;
          const active = item.href === home ? path === home : path.startsWith(item.href);
          return (
            <DockIcon key={item.key}>
              <Link
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex size-10 items-center justify-center rounded-full hover:bg-accent",
                  active && "text-primary",
                )}
              >
                <Icon aria-hidden className="size-4" />
              </Link>
            </DockIcon>
          );
        })}
        <Separator orientation="vertical" className="h-full" />
        <DockIcon>
          <ThemeToggle locale={site.locale} />
        </DockIcon>
      </Dock>
    </nav>
  );
}
