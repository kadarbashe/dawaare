import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * A link whose click area covers its whole row. The row needs `relative`, and
 * any button in it needs `relative` too, to stay on top.
 */
export default function RowLink({
  className,
  ...props
}: React.ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        "font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring",
        className,
      )}
      {...props}
    />
  );
}
