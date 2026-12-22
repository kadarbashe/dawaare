import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";

export default function CustomerNotFound() {
  return (
    <EmptyState
      className="flex-1"
      title="Nothing at this address"
      body="The customer or sale may have been removed, or the link is wrong."
      action={
        <Button variant="outline" asChild>
          <Link href="/customers">Show all customers</Link>
        </Button>
      }
    />
  );
}
