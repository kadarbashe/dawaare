"use client";

import Link from "next/link";
import { ArrowLeft, Menu, Search } from "lucide-react";
import { Button } from "./ui/button";
import { useShell } from "./shell-context";

/**
 * The line at the top of every page: its title, a way back when there is one,
 * and the page's own actions as children. On a phone, actions that don't fit
 * next to the title move to a second line.
 */
export default function Topbar({
  page,
  back,
  children,
}: {
  page: string;
  back?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  const { open_nav, open_search } = useShell();

  return (
    <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-2 gap-y-2 border-b border-border px-4 py-2 md:px-6 lg:px-8">
      <div className="flex min-w-0 flex-1 basis-32 items-center gap-1.5">
        <Button
          variant="ghost"
          size="icon"
          className="-ml-2 lg:hidden"
          onClick={open_nav}
          aria-label="Open the menu"
        >
          <Menu aria-hidden />
        </Button>
        {back && (
          <Button variant="ghost" size="icon-sm" className="lg:-ml-2" asChild>
            <Link href={back.href} aria-label={back.label} title={back.label}>
              <ArrowLeft aria-hidden />
            </Link>
          </Button>
        )}
        <h1 className="truncate text-lg font-medium tracking-tight">{page}</h1>
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={open_search}
        aria-label="Search"
      >
        <Search aria-hidden />
      </Button>
      {children && (
        <div className="flex min-w-0 items-center gap-2">{children}</div>
      )}
    </header>
  );
}
