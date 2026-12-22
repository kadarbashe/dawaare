import Image from "next/image";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";

/** A person's photo, or their initials when there isn't one. */
export function Avatar({
  name,
  image,
  size = 32,
  className,
}: {
  name: string;
  image?: string | null;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-foreground/8 text-xs font-medium text-muted-foreground",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {image ? (
        <Image
          src={image}
          alt=""
          fill
          sizes={`${size}px`}
          className="object-cover"
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}

/** A product's picture on a plain tile, or its first letter without one. */
export function ProductThumb({
  name,
  image,
  size = 40,
  className,
}: {
  name: string;
  image?: string | null;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-sm font-medium text-faint",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {image ? (
        <Image
          src={image}
          alt=""
          fill
          sizes={`${size}px`}
          className="object-cover"
        />
      ) : (
        name.trim().charAt(0).toUpperCase()
      )}
    </span>
  );
}
