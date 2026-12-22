"use client";

import React from "react";
import { Select } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DropdownOption {
  label: string;
  value: string;
  id?: string;
}

interface SimpleDropdownProps {
  options: DropdownOption[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  icon?: React.ReactNode;
  setCatId?: (val: string) => void;
  id?: string;
  /** Read out by screen readers. Skip it when a <label> points at `id`. */
  label?: string;
  disabled?: boolean;
  invalid?: boolean;
}

// Radix keeps "" for "nothing chosen", so an option whose value is "" needs a
// stand-in while it is inside the menu.
const EMPTY = "__empty__";

export default function SimpleDropdown({
  options,
  value,
  onChange,
  placeholder = "Select",
  className,
  icon,
  setCatId,
  id,
  label,
  disabled,
  invalid,
}: SimpleDropdownProps) {
  const has_empty_option = options.some((option) => option.value === "");

  const selected = options.find((option) => option.value === value);

  const handle_change = (next: string) => {
    const picked = next === EMPTY ? "" : next;
    onChange(picked);
    setCatId?.(options.find((option) => option.value === picked)?.id ?? "");
  };

  return (
    <Select.Root
      value={value === "" && has_empty_option ? EMPTY : value}
      onValueChange={handle_change}
      disabled={disabled}
    >
      <Select.Trigger
        id={id}
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={cn(
          "flex h-9 w-full items-center gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm transition-colors duration-150 ease-soft hover:border-foreground/30 disabled:opacity-50 aria-invalid:border-danger data-[placeholder]:text-faint",
          className,
        )}
      >
        {icon && (
          <span className="flex shrink-0 text-faint [&_svg]:size-4">{icon}</span>
        )}
        <span className="min-w-0 flex-1 truncate">
          {/* Named here because Radix only learns an item's text once the menu
              has been opened. Never undefined, or Radix would write its own
              copy into the same place. */}
          <Select.Value placeholder={placeholder}>
            {selected?.label ?? ""}
          </Select.Value>
        </span>
        <Select.Icon className="shrink-0 text-faint">
          <ChevronDown className="size-4" />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={4}
          className="z-60 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-xl border border-border bg-popover shadow-panel duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-1"
        >
          <Select.Viewport className="max-h-72 p-1">
            {options.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value === "" ? EMPTY : option.value}
                className="flex h-9 cursor-pointer items-center justify-between gap-4 rounded-lg px-2.5 text-sm outline-none select-none data-[highlighted]:bg-muted"
              >
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check className="size-4 text-primary-text" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
