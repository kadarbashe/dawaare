import * as React from "react";
import { cn } from "@/lib/utils";

const box =
  "w-full rounded-lg border border-input bg-card text-sm text-foreground transition-colors duration-150 ease-soft placeholder:text-faint hover:border-foreground/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger";

type InputProps = React.ComponentProps<"input"> & {
  /** Fixed text or an icon inside the box, before the value. */
  lead?: React.ReactNode;
  /** Fixed text, a unit or a small button inside the box, after the value. */
  trail?: React.ReactNode;
  /** Classes for the outer box when there is a lead or trail. */
  boxClassName?: string;
};

export function Input({
  className,
  boxClassName,
  lead,
  trail,
  ...props
}: InputProps) {
  if (!lead && !trail) {
    return <input className={cn(box, "h-9 px-3", className)} {...props} />;
  }

  return (
    <div
      className={cn(
        box,
        "flex h-9 items-center gap-2 px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring has-aria-invalid:border-danger has-disabled:opacity-50",
        boxClassName,
      )}
    >
      {lead && (
        <span className="flex shrink-0 items-center text-faint [&_svg]:size-4">
          {lead}
        </span>
      )}
      <input
        className={cn(
          "h-full w-full min-w-0 bg-transparent placeholder:text-faint focus-visible:outline-none disabled:cursor-not-allowed",
          className,
        )}
        {...props}
      />
      {trail && (
        <span className="flex shrink-0 items-center text-faint [&_svg]:size-4">
          {trail}
        </span>
      )}
    </div>
  );
}

export function Textarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(box, "min-h-18 resize-y px-3 py-2", className)}
      {...props}
    />
  );
}
