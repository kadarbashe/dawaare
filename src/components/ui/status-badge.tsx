import { cn } from "@/lib/utils";
import { is_low_stock_qty } from "@/lib/sale-rules";

type Tone = "good" | "warn" | "bad" | "plain";

const tones: Record<Tone, string> = {
  good: "bg-success/9 text-success dark:bg-success/14",
  warn: "bg-warning/9 text-warning dark:bg-warning/14",
  bad: "bg-danger/9 text-danger dark:bg-danger/14",
  plain: "bg-muted text-muted-foreground",
};

/** A small label with a mark whose shape carries the meaning without colour. */
export function Badge({
  tone = "plain",
  mark = "none",
  className,
  children,
}: {
  tone?: Tone;
  mark?: "full" | "half" | "empty" | "none";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {mark !== "none" && (
        <span
          aria-hidden
          className="size-2 rounded-full border-[1.5px] border-current"
          style={{
            background:
              mark === "full"
                ? "currentColor"
                : mark === "half"
                  ? "linear-gradient(90deg, currentColor 50%, transparent 50%)"
                  : undefined,
          }}
        />
      )}
      {children}
    </span>
  );
}

/** Paid, part paid or unpaid. */
export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  if (status === "paid") {
    return (
      <Badge tone="good" mark="full" className={className}>
        Paid
      </Badge>
    );
  }
  if (status === "partial") {
    return (
      <Badge tone="warn" mark="half" className={className}>
        Part paid
      </Badge>
    );
  }
  return (
    <Badge tone="bad" mark="empty" className={className}>
      Unpaid
    </Badge>
  );
}

/** How many are left. Zero is checked before low so it is never hidden. */
export function StockBadge({
  qty,
  className,
}: {
  qty: number;
  className?: string;
}) {
  if (qty <= 0) {
    return (
      <Badge tone="bad" mark="empty" className={className}>
        Out of stock
      </Badge>
    );
  }
  if (is_low_stock_qty(qty)) {
    return (
      <Badge tone="warn" mark="half" className={className}>
        {qty} left
      </Badge>
    );
  }
  return (
    <Badge tone="plain" className={className}>
      {qty} in stock
    </Badge>
  );
}
