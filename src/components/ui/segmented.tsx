"use client";

import * as React from "react";
import { ToggleGroup } from "radix-ui";
import { cn } from "@/lib/utils";

export type SegmentedOption<T extends string = string> = {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
};

/** Two to five choices side by side, one always selected. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  size = "default",
  stretch = false,
  className,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Read out by screen readers, so always give one. */
  label: string;
  size?: "default" | "lg";
  /** Share the full width equally instead of hugging the labels. */
  stretch?: boolean;
  className?: string;
}) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next as T);
      }}
      aria-label={label}
      className={cn(
        "inline-flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-muted p-0.5",
        stretch && "flex w-full",
        className,
      )}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className={cn(
            "flex shrink-0 items-center justify-center gap-1.5 rounded-md px-3 text-sm whitespace-nowrap text-muted-foreground transition-colors duration-150 ease-soft hover:text-foreground focus-visible:outline-offset-0 disabled:opacity-50 data-[state=on]:bg-card data-[state=on]:font-medium data-[state=on]:text-foreground data-[state=on]:shadow-xs dark:data-[state=on]:bg-foreground/12",
            size === "lg" ? "h-10" : "h-8",
            stretch && "flex-1",
          )}
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
