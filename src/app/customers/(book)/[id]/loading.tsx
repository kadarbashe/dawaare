import PageBody from "@/components/PageBody";

/** Only the right side: the customer list stays where it is. */
export default function Loading() {
  return (
    <PageBody>
      <div
        role="status"
        aria-label="Loading"
        className="flex flex-col gap-6 *:rounded-xl *:bg-foreground/5"
      >
        <div className="h-12" />
        <div className="h-26" />
        <div className="h-80" />
      </div>
    </PageBody>
  );
}
