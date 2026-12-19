"use client";

import { Button } from "@portfolio/ui/components/button";
import { useSidebar } from "@portfolio/ui/components/sidebar";
import { Menu, PanelLeft } from "lucide-react";

/** Wide screens: hides or shows the sidebar; its name says which (spec admin-shell). */
export function SidebarToggle() {
  const { open, toggleSidebar } = useSidebar();
  const label = open ? "Hide sidebar" : "Show sidebar";
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={toggleSidebar}
      aria-label={label}
      aria-expanded={open}
      title={label}
      className="hidden text-muted-foreground md:inline-flex"
    >
      <PanelLeft />
    </Button>
  );
}

/** Small screens: the bar above the panel that opens the full-screen menu. */
export function MobileMenuBar() {
  const { setOpenMobile } = useSidebar();
  return (
    <div className="flex h-9 shrink-0 items-center md:hidden">
      <Button variant="ghost" size="sm" onClick={() => setOpenMobile(true)}>
        <Menu />
        Menu
      </Button>
    </div>
  );
}
