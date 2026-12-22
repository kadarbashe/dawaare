import { cn } from "@/lib/utils";

/** The scrolling area under the page header, with the page's margins. */
export default function PageBody({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-0 flex-1 overflow-y-auto">
      <div
        className={cn(
          "mx-auto flex w-full max-w-360 flex-col gap-6 px-4 py-5 md:px-6 lg:px-8 lg:py-6",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
