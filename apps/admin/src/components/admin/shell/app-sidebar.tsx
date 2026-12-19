"use client";

import { Button } from "@portfolio/ui/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@portfolio/ui/components/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@portfolio/ui/components/sidebar";
import {
  Briefcase,
  ChevronRight,
  Globe,
  LayoutDashboard,
  type LucideIcon,
  ShieldCheck,
  TrendingUp,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { activeHref, ADMIN_NAV, DASHBOARD, groupOf, type NavIcon } from "../nav-model";
import { writeNavGroups } from "./nav-groups-cookie";

const ICONS: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  site: Globe,
  about: UserRound,
  work: Briefcase,
  growth: TrendingUp,
  security: ShieldCheck,
};

/**
 * The admin sidebar (spec admin-shell): Dashboard, then collapsible groups with
 * a tree line. On small screens the shared Sidebar renders this inside a
 * full-screen sheet.
 */
export function AppSidebar({
  initialGroups,
  header,
  footer,
}: {
  initialGroups: Record<string, boolean>;
  header?: ReactNode;
  footer?: ReactNode;
}) {
  const pathname = usePathname();
  const current = activeHref(pathname);
  const currentGroup = current ? groupOf(current)?.id : undefined;
  const { isMobile, setOpenMobile } = useSidebar();
  const [groups, setGroups] = useState(initialGroups);
  // The current page's group is open on arrival; collapsing it while there is allowed.
  const [closedHere, setClosedHere] = useState<{ id: string; path: string } | null>(null);

  const isOpen = (id: string) =>
    id === currentGroup
      ? !(closedHere?.id === id && closedHere.path === pathname)
      : (groups[id] ?? true);

  const toggle = (id: string, open: boolean) => {
    const next = { ...groups, [id]: open };
    setGroups(next);
    writeNavGroups(next);
    if (id === currentGroup) setClosedHere(open ? null : { id, path: pathname });
  };

  const close = () => {
    if (isMobile) setOpenMobile(false);
  };

  const DashIcon = ICONS[DASHBOARD.icon];
  return (
    <Sidebar variant="inset" collapsible="offcanvas">
      <SidebarHeader className="gap-3 px-3 pb-3">
        <div className="flex h-8 items-center justify-between gap-2">
          <Link href="/" onClick={close} className="px-2 text-sm font-semibold">
            admin.sabbirhossain.dev
          </Link>
          {isMobile && (
            <Button variant="ghost" size="icon-sm" onClick={close} aria-label="Close menu">
              <X />
            </Button>
          )}
        </div>
        {header}
      </SidebarHeader>
      <SidebarContent className="px-3 pb-3">
        <nav aria-label="Admin">
          <SidebarMenu className="gap-1.5">
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={current === DASHBOARD.href}>
                <Link
                  href={DASHBOARD.href}
                  onClick={close}
                  aria-current={current === DASHBOARD.href ? "page" : undefined}
                >
                  <DashIcon />
                  <span>{DASHBOARD.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {ADMIN_NAV.map((g) => {
              const Icon = ICONS[g.icon];
              return (
                <Collapsible
                  key={g.id}
                  asChild
                  open={isOpen(g.id)}
                  onOpenChange={(o) => toggle(g.id, o)}
                  className="group/collapsible"
                >
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton>
                        <Icon />
                        <span>{g.label}</span>
                        <ChevronRight
                          aria-hidden="true"
                          className="ml-auto text-faint transition-transform group-data-[state=open]/collapsible:rotate-90"
                        />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <SidebarMenuSub className="mr-0 mt-1 gap-1 border-line py-1">
                        {g.items.map((i) => (
                          <SidebarMenuSubItem key={i.href}>
                            <SidebarMenuSubButton
                              asChild
                              isActive={current === i.href}
                              className="h-8"
                            >
                              <Link
                                href={i.href}
                                onClick={close}
                                aria-current={current === i.href ? "page" : undefined}
                              >
                                <span>{i.label}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              );
            })}
          </SidebarMenu>
        </nav>
      </SidebarContent>
      {footer && <SidebarFooter className="px-3 pb-3">{footer}</SidebarFooter>}
    </Sidebar>
  );
}
