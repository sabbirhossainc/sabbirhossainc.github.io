"use client";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@portfolio/ui/components/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@portfolio/ui/components/dialog";
import { useSidebar } from "@portfolio/ui/components/sidebar";
import { Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { PaletteGroup } from "../nav-model";

const PaletteContext = createContext<{ open: () => void } | null>(null);

/**
 * The command palette (spec admin-shell, design D7). Ctrl K / ⌘K opens it from
 * anywhere, text fields included (the key is taken before the field sees it).
 * Choosing an entry navigates and closes it.
 *
 * Built from the shared Dialog and Command parts rather than CommandDialog,
 * whose screen-reader title renders outside the dialog and so stays in the
 * page while the palette is closed.
 */
export function CommandPaletteProvider({
  groups,
  children,
}: {
  groups: PaletteGroup[];
  children: ReactNode;
}) {
  const [isOpen, setOpen] = useState(false);
  const openRef = useRef(false);
  useEffect(() => {
    openRef.current = isOpen;
  }, [isOpen]);
  const router = useRouter();
  // No Dialog.Trigger here, so Radix has nothing to refocus on close: keep
  // what had focus when the palette opened and give it back (or #main).
  const returnTo = useRef<HTMLElement | null>(null);
  const remember = () => {
    returnTo.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // e.code too, so the shortcut works under a Bangla (non-Latin) layout.
      const k = e.key.toLowerCase() === "k" || e.code === "KeyK";
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && k) {
        e.preventDefault();
        if (!openRef.current) remember();
        setOpen(!openRef.current);
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, []);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const value = useMemo(
    () => ({
      open: () => {
        remember();
        setOpen(true);
      },
    }),
    [],
  );

  return (
    <PaletteContext.Provider value={value}>
      {children}
      <Dialog open={isOpen} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            const back = returnTo.current;
            (back?.isConnected ? back : document.getElementById("main"))?.focus();
          }}
          className="top-1/4 translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-[560px]"
        >
          <DialogTitle className="sr-only">Command palette</DialogTitle>
          <DialogDescription className="sr-only">
            Type to find a page or an action, then press Enter.
          </DialogDescription>
          <Command loop>
            <CommandInput placeholder="Go to or create…" aria-label="Search pages and actions" />
            <CommandList className="max-h-[min(60vh,400px)]">
              <CommandEmpty>Nothing matches.</CommandEmpty>
              {groups.map((g) => (
                <CommandGroup key={g.heading} heading={g.heading}>
                  {g.items.map((e) => (
                    <CommandItem
                      key={e.id}
                      value={`${e.label} ${e.href}`}
                      onSelect={() => go(e.href)}
                    >
                      {e.create && <Plus aria-hidden="true" />}
                      {e.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </PaletteContext.Provider>
  );
}

const noSubscribe = () => () => {};
const clientShortcut = () => {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform ?? navigator.platform ?? "";
  return /mac|iphone|ipad/i.test(platform) ? "⌘K" : "Ctrl K";
};

/** ⌘K on Apple platforms, Ctrl K elsewhere (and on the server). */
const useShortcutLabel = () => useSyncExternalStore(noSubscribe, clientShortcut, () => "Ctrl K");

/** The sidebar's Search button. In the mobile menu it closes the menu first. */
export function PaletteSearchButton() {
  const ctx = useContext(PaletteContext);
  const { isMobile, setOpenMobile } = useSidebar();
  const shortcut = useShortcutLabel();
  const open = useCallback(() => {
    if (isMobile) setOpenMobile(false);
    ctx?.open();
  }, [ctx, isMobile, setOpenMobile]);
  return (
    <button
      type="button"
      onClick={open}
      className="flex h-7 w-full items-center gap-2 rounded-md bg-raised px-2 text-sm text-muted-foreground shadow-input hover:text-foreground"
    >
      <Search aria-hidden="true" className="size-3.5" />
      <span className="flex-1 text-left">Search</span>
      <kbd className="rounded-[4px] bg-background px-1 text-[11px] text-faint shadow-raised">
        {shortcut}
      </kbd>
    </button>
  );
}
