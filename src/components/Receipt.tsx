import { cn } from "@/lib/utils";

/**
 * A strip of till paper with torn edges. Only for things that are a sale: the
 * terminal's checkout, a sale's details and a customer's debt.
 */
export function Receipt({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    // The mask cuts off borders and shadows, so the outline is a filter on
    // the wrapper instead.
    <div className="[filter:drop-shadow(0_0_1px_rgb(0_0_0/0.28))_drop-shadow(0_2px_5px_rgb(0_0_0/0.07))] dark:[filter:none]">
      <div
        className={cn(
          "receipt-paper bg-card px-5 py-7 dark:bg-popover",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** The dashed line between the parts of a receipt. */
export function ReceiptRule({ className }: { className?: string }) {
  return (
    <hr
      className={cn("my-4 border-0 border-t border-dashed border-input", className)}
    />
  );
}

/** A label on the left and a figure on the right, in receipt type. */
export function ReceiptLine({
  label,
  value,
  strong,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  strong?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-4 py-0.5",
        strong ? "text-base font-medium" : "text-sm",
        className,
      )}
    >
      <span className={cn("min-w-0", !strong && "text-muted-foreground")}>
        {label}
      </span>
      <span className="shrink-0 font-mono tabular-nums">{value}</span>
    </div>
  );
}
