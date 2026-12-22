import Link from "next/link";
import { cn } from "@/lib/utils";

/** The plain white panel most content sits on. */
export function Card({
  className,
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-xl border border-border bg-card",
        className,
      )}
      {...props}
    />
  );
}

/** A card's title line, with one optional action at the far end. */
export function CardHeader({
  title,
  note,
  action,
  className,
}: {
  title: React.ReactNode;
  note?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-base font-medium text-balance">{title}</h2>
        {note && <p className="text-sm text-faint">{note}</p>}
      </div>
      {action}
    </div>
  );
}

/** Headline numbers in one card, split by hairlines. Holds two to four. */
export function StatStrip({
  className,
  ...props
}: React.ComponentProps<"dl">) {
  return (
    <dl
      className={cn(
        // The 1px gap over the border colour draws the hairlines, so they
        // stay right however the cells wrap.
        "grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border max-lg:[&>:last-child:nth-child(odd)]:col-span-2 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none",
        className,
      )}
      {...props}
    />
  );
}

export function Stat({
  label,
  value,
  note,
  tone = "plain",
  href,
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  /** Colours the note only. The number itself always stays neutral. */
  tone?: "plain" | "good" | "warn" | "bad";
  /** Makes the whole cell a link to the list behind the number. */
  href?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-col gap-1 bg-card px-5 py-4 max-sm:px-4",
        href && "transition-colors duration-150 ease-soft hover:bg-muted",
      )}
    >
      <dt className="text-sm text-muted-foreground">
        {href ? (
          <Link
            href={href}
            className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
          >
            {label}
          </Link>
        ) : (
          label
        )}
      </dt>
      <dd className="truncate text-2xl font-medium tracking-tight">{value}</dd>
      {note && (
        <dd
          className={cn(
            "text-sm",
            tone === "plain" && "text-faint",
            tone === "good" && "text-success",
            tone === "warn" && "text-warning",
            tone === "bad" && "text-danger",
          )}
        >
          {note}
        </dd>
      )}
    </div>
  );
}

/** What a list shows when it has nothing in it, and the way out of that. */
export function EmptyState({
  title,
  body,
  action,
  className,
}: {
  title: string;
  body?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-1 px-6 py-12 text-center",
        className,
      )}
    >
      <p className="font-medium">{title}</p>
      {body && (
        <p className="max-w-sm text-pretty text-muted-foreground">{body}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
