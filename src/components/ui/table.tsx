"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { format_count } from "@/lib/format";
import { Button } from "./button";

/** Scrolls sideways on its own, so a wide table never widens the page. */
export function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div className="w-full overflow-x-auto">
      <table
        className={cn("w-full border-collapse text-left text-sm", className)}
        {...props}
      />
    </div>
  );
}

export function THead({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      className={cn("border-b border-border text-faint", className)}
      {...props}
    />
  );
}

export function TBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      className={cn("divide-y divide-border", className)}
      {...props}
    />
  );
}

/** Pass `interactive` on rows that open something when clicked. */
export function TR({
  interactive,
  className,
  ...props
}: React.ComponentProps<"tr"> & { interactive?: boolean }) {
  return (
    <tr
      className={cn(
        interactive &&
          "cursor-pointer transition-colors duration-150 ease-soft hover:bg-muted/60 focus-visible:-outline-offset-2",
        className,
      )}
      {...props}
    />
  );
}

/** `numeric` lines money and counts up on the right. */
export function TH({
  numeric,
  className,
  ...props
}: React.ComponentProps<"th"> & { numeric?: boolean }) {
  return (
    <th
      scope="col"
      className={cn(
        "h-10 px-3 font-normal whitespace-nowrap first:pl-5 last:pr-5",
        numeric && "text-right",
        className,
      )}
      {...props}
    />
  );
}

export function TD({
  numeric,
  className,
  ...props
}: React.ComponentProps<"td"> & { numeric?: boolean }) {
  return (
    <td
      className={cn(
        "h-14 px-3 py-2 first:pl-5 last:pr-5",
        numeric && "text-right whitespace-nowrap tabular-nums",
        className,
      )}
      {...props}
    />
  );
}

/** "1 to 20 of 194" with previous and next. Hidden while one page is enough. */
export function Pager({
  page,
  page_size,
  total,
  onPage,
  pending,
  className,
}: {
  /** Counts from 1. */
  page: number;
  page_size: number;
  total: number;
  onPage: (page: number) => void;
  pending?: boolean;
  className?: string;
}) {
  const last_page = Math.max(1, Math.ceil(total / page_size));
  if (last_page === 1) return null;

  const from = (page - 1) * page_size + 1;
  const to = Math.min(page * page_size, total);

  return (
    <nav
      aria-label="Pages"
      className={cn(
        "flex items-center justify-between gap-4 border-t border-border px-5 py-2.5",
        className,
      )}
    >
      <p className="text-faint tabular-nums">
        {format_count(from)} to {format_count(to)} of {format_count(total)}
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          disabled={page <= 1 || pending}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft aria-hidden />
          Previous
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={page >= last_page || pending}
          onClick={() => onPage(page + 1)}
        >
          Next
          <ChevronRight aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
