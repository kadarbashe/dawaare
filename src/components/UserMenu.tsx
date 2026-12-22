"use client";

import { useState } from "react";
import { DropdownMenu } from "radix-ui";
import { Check, ChevronsUpDown, LogOut } from "lucide-react";
import toast from "react-hot-toast";
import { authClient } from "@/lib/auth-client";
import type { User } from "@/lib/auth";
import { set_theme, useTheme, type ThemeChoice } from "@/lib/theme";
import { Avatar } from "./ui/avatar";

const themes: { value: ThemeChoice; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Same as this device" },
];

const item_class =
  "flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-sm outline-none select-none data-[highlighted]:bg-muted data-[disabled]:opacity-50";

/** Who is signed in, the colour theme, and the way out. */
export default function UserMenu() {
  const { data: session } = authClient.useSession();
  const user = session?.user as User | undefined;
  const theme = useTheme();
  const [signing_out, setSigningOut] = useState(false);

  const sign_out = async () => {
    setSigningOut(true);
    const { error } = await authClient.signOut();
    if (error) {
      setSigningOut(false);
      toast.error("Could not sign out. Check the connection and try again.");
      return;
    }
    // A full page load, so nothing from this account stays in memory.
    window.location.assign("/login");
  };

  if (!user) {
    return (
      <div className="flex h-11 items-center gap-2.5 px-2" aria-hidden>
        <span className="size-8 rounded-full bg-foreground/8" />
        <span className="h-3 w-24 rounded bg-foreground/8" />
      </div>
    );
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="flex h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left transition-colors duration-150 ease-soft hover:bg-muted data-[state=open]:bg-muted">
        <Avatar name={user.name} image={user.image} />
        <span className="min-w-0 flex-1">
          {/* Staff names are saved in lower case. */}
          <span className="block truncate text-sm leading-tight font-medium capitalize">
            {user.name}
          </span>
          <span className="block text-xs text-faint">
            {user.role === "ADMIN" ? "Admin" : "Seller"}
          </span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-faint" aria-hidden />
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          align="start"
          sideOffset={6}
          className="z-60 w-(--radix-dropdown-menu-trigger-width) min-w-52 rounded-xl border border-border bg-popover p-1 shadow-panel duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-1"
        >
          <DropdownMenu.Label className="px-2.5 pt-2 pb-1 text-xs text-faint">
            Theme
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup
            value={theme}
            onValueChange={(value) => set_theme(value as ThemeChoice)}
          >
            {themes.map((option) => (
              <DropdownMenu.RadioItem
                key={option.value}
                value={option.value}
                // Keeps the menu open, so the choice can be compared.
                onSelect={(event) => event.preventDefault()}
                className={item_class}
              >
                <span className="flex-1">{option.label}</span>
                <DropdownMenu.ItemIndicator>
                  <Check className="size-4 text-primary-text" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            className={item_class}
            disabled={signing_out}
            onSelect={sign_out}
          >
            <LogOut className="size-4 text-faint" aria-hidden />
            {signing_out ? "Signing out" : "Sign out"}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
