import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Page not found | Dawaare",
};

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-medium tracking-tight">
        This page doesn&apos;t exist
      </h1>
      <p className="mt-2 max-w-sm text-pretty text-muted-foreground">
        The link may be old, or the product, sale or customer it pointed to was
        deleted.
      </p>
      <Button className="mt-6" asChild>
        <Link href="/dashboard">Go to the dashboard</Link>
      </Button>
    </div>
  );
}
