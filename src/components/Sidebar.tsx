"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChartNoAxesColumn,
  Package,
  ReceiptText,
  ScanBarcode,
  Search,
  Settings,
  Store,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import UserMenu from "./UserMenu";
import { useShell } from "./shell-context";
import { Kbd } from "./ui/kbd";

type NavItem = { href: string; label: string; icon: LucideIcon };

const nav_items: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: ChartNoAxesColumn },
  { href: "/terminal", label: "Terminal", icon: ScanBarcode },
  { href: "/inventory", label: "Inventory", icon: Package },
  { href: "/sales", label: "Sales", icon: ReceiptText },
  { href: "/customers", label: "Customers", icon: Users },
];

const settings_item: NavItem = {
  href: "/settings",
  label: "Settings",
  icon: Settings,
};

function NavLink({
  item,
  pathname,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors duration-150 ease-soft max-lg:h-11",
        active
          ? "bg-primary/9 font-medium text-primary-text dark:bg-primary/14"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="size-4.5 shrink-0" aria-hidden />
      {item.label}
    </Link>
  );
}

/** The menu. `onNavigate` lets the mobile drawer close itself. */
export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { open_search } = useShell();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2.5 px-5">
        <Store className="size-5 text-primary" aria-hidden />
        <span className="text-base font-semibold tracking-tight">Dawaare</span>
      </div>

      <div className="px-3 pt-1 pb-4">
        <button
          type="button"
          onClick={open_search}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg border border-input px-2.5 text-sm text-faint transition-colors duration-150 ease-soft hover:bg-muted max-lg:h-11"
        >
          <Search className="size-4 shrink-0" aria-hidden />
          <span className="flex-1 text-left">Search</span>
          <Kbd className="max-lg:hidden">Ctrl K</Kbd>
        </button>
      </div>

      <nav
        aria-label="Main"
        className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3"
      >
        {nav_items.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            pathname={pathname}
            onNavigate={onNavigate}
          />
        ))}
        <div className="mt-auto pt-4">
          <NavLink
            item={settings_item}
            pathname={pathname}
            onNavigate={onNavigate}
          />
        </div>
      </nav>

      <div className="mt-3 border-t border-border p-3">
        <UserMenu />
      </div>
    </div>
  );
}
