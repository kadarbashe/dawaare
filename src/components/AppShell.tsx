"use client";

import { useEffect, useMemo, useState } from "react";
import { Dialog } from "radix-ui";
import Sidebar from "./Sidebar";
import SearchModal from "./ui/SearchModal";
import { ShellContext } from "./shell-context";

/**
 * Everything around a page: the menu on the left, which becomes a drawer on
 * small screens, and the search that Ctrl+K opens from anywhere.
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const [nav_open, setNavOpen] = useState(false);
  const [search_open, setSearchOpen] = useState(false);

  useEffect(() => {
    const handle_key = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handle_key);
    return () => window.removeEventListener("keydown", handle_key);
  }, []);

  const shell = useMemo(
    () => ({
      open_nav: () => setNavOpen(true),
      open_search: () => {
        setNavOpen(false);
        setSearchOpen(true);
      },
    }),
    [],
  );

  return (
    <ShellContext.Provider value={shell}>
      <a
        href="#page"
        className="sr-only rounded-lg bg-popover px-3 py-2 shadow-panel focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-60"
      >
        Skip the menu
      </a>
      <div className="flex h-dvh overflow-hidden">
        <aside className="hidden w-60 shrink-0 border-r border-border bg-sidebar lg:block">
          <Sidebar />
        </aside>

        <Dialog.Root open={nav_open} onOpenChange={setNavOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-overlay duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 lg:hidden" />
            <Dialog.Content
              aria-describedby={undefined}
              className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-border bg-sidebar duration-200 ease-soft focus-visible:outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-left lg:hidden"
            >
              <Dialog.Title className="sr-only">Menu</Dialog.Title>
              <Sidebar onNavigate={() => setNavOpen(false)} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        <main
          id="page"
          tabIndex={-1}
          className="relative flex min-w-0 flex-1 flex-col overflow-hidden focus-visible:outline-none"
        >
          {children}
        </main>
      </div>

      <SearchModal isOpen={search_open} onClose={() => setSearchOpen(false)} />
    </ShellContext.Provider>
  );
}
