import { cn } from "@/lib/utils";

/** The key that triggers the control it sits next to. */
export function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 shrink-0 items-center rounded-md border border-border px-1.5 font-sans text-xs text-faint",
        className,
      )}
      {...props}
    />
  );
}
