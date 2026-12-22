import { cn } from "@/lib/utils";

function Block({ className }: { className?: string }) {
  return <div className={cn("rounded-xl bg-foreground/5", className)} />;
}

/**
 * The page's own shape in grey, shown while it loads. It holds still on
 * purpose: these pages load quickly and a pulse only makes the wait look long.
 */
export default function PageSkeleton({
  variant,
}: {
  variant: "overview" | "list" | "till" | "split";
}) {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      role="status"
      aria-label="Loading"
    >
      <div className="flex h-14 shrink-0 items-center border-b border-border px-4 md:px-6 lg:px-8">
        <Block className="h-5 w-32 rounded-md" />
      </div>

      {variant === "till" ? (
        <div className="grid min-h-0 flex-1 gap-6 p-4 md:p-6 lg:grid-cols-[1fr_400px]">
          <div className="flex flex-col gap-4">
            <Block className="h-12" />
            <Block className="flex-1" />
          </div>
          <Block className="hidden lg:block" />
        </div>
      ) : variant === "split" ? (
        <div className="grid min-h-0 flex-1 lg:grid-cols-[340px_1fr]">
          <div className="flex flex-col gap-3 border-r border-border p-4">
            <Block className="h-9 rounded-lg" />
            {Array.from({ length: 8 }, (_, i) => (
              <Block key={i} className="h-14 rounded-lg" />
            ))}
          </div>
          <div className="hidden flex-col gap-6 p-6 lg:flex">
            <Block className="h-24" />
            <Block className="h-80" />
          </div>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-360 flex-col gap-6 px-4 py-5 md:px-6 lg:px-8 lg:py-6">
          <Block className="h-26" />
          {variant === "overview" ? (
            <>
              <div className="grid gap-6 lg:grid-cols-3">
                <Block className="h-96 lg:col-span-2" />
                <Block className="h-96" />
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <Block className="h-72" />
                <Block className="h-72" />
              </div>
            </>
          ) : (
            <Block className="h-130" />
          )}
        </div>
      )}
    </div>
  );
}
