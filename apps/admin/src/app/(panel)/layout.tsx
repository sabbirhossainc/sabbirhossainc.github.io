import { SidebarProvider } from "@portfolio/ui/components/sidebar";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { AccountMenu } from "@/components/admin/shell/account-menu";
import { AppSidebar } from "@/components/admin/shell/app-sidebar";
import { paletteEntries } from "@/components/admin/nav-model";
import { CrumbProvider, TopBarBreadcrumb } from "@/components/admin/shell/breadcrumb";
import {
  CommandPaletteProvider,
  PaletteSearchButton,
} from "@/components/admin/shell/command-palette";
import { NAV_GROUPS_COOKIE, parseNavGroups } from "@/components/admin/shell/nav-groups-cookie";
import { MobileMenuBar, SidebarToggle } from "@/components/admin/shell/sidebar-toggle";
import { signOut } from "@/server/admin/actions";
import { ADMIN_NAV, ENTITIES } from "@/server/admin/entities";
import { env } from "@/server/env";
import { requireOwner } from "@/server/guard";

/**
 * The owner shell (spec admin-shell, design D4): the canvas holds the sidebar
 * and an inset panel; only the panel's main area scrolls.
 */
async function Shell({ children }: { children: React.ReactNode }) {
  const me = await requireOwner();
  const jar = await cookies();
  const sidebarOpen = jar.get("sidebar_state")?.value !== "false";
  const groups = parseNavGroups(jar.get(NAV_GROUPS_COOKIE)?.value);
  const palette = paletteEntries(
    ADMIN_NAV,
    Object.entries(ENTITIES).map(([key, e]) => ({ key, singular: e.singular })),
  );
  return (
    <SidebarProvider
      defaultOpen={sidebarOpen}
      style={{ "--sidebar-width": "16rem" } as React.CSSProperties}
      className="h-dvh min-h-0 overflow-hidden"
    >
      <CommandPaletteProvider groups={palette}>
        <AppSidebar initialGroups={groups} header={<PaletteSearchButton />} />
        <div
          data-slot="admin-column"
          className="flex min-w-0 flex-1 flex-col gap-2 p-2 md:p-0 md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2"
        >
          <MobileMenuBar />
          <CrumbProvider>
            <div
              data-slot="admin-panel"
              className="flex min-h-0 flex-1 flex-col overflow-hidden bg-panel"
            >
              <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line pr-2 pl-2.5">
                <SidebarToggle />
                <div className="flex min-w-0 flex-1 items-center">
                  <TopBarBreadcrumb />
                </div>
                <a
                  href={env.SITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-hover hover:text-foreground sm:inline"
                >
                  View site
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <AccountMenu
                  name={me.name}
                  email={me.email}
                  siteUrl={env.SITE_URL}
                  signOut={signOut}
                />
              </header>
              <main id="main" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto p-4 md:p-8">
                {children}
              </main>
            </div>
          </CrumbProvider>
        </div>
      </CommandPaletteProvider>
    </SidebarProvider>
  );
}

/** Everything under here is owner-only; the guard runs on every request. */
export default function Panel({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-muted-foreground">Loading…</p>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
