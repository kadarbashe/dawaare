"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AlertWindow from "@/components/AlertWindow";
import { plural } from "@/lib/format";

/**
 * The cart only lives on this page. This asks before a reload, a closed tab or
 * a link in the menu throws it away.
 */
export default function LeaveGuard({ units }: { units: number }) {
  const router = useRouter();
  const [href, setHref] = useState<string | null>(null);
  const has_cart = units > 0;

  useEffect(() => {
    if (!has_cart) return;

    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older versions of Chrome and Edge only look at this.
      event.returnValue = true;
    };

    // Links inside the app don't unload the page, so the browser's own warning
    // never shows for them.
    const catch_link = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        return;
      }
      const link =
        event.target instanceof Element ? event.target.closest("a") : null;
      if (!link?.href || link.target === "_blank") return;

      const url = new URL(link.href);
      if (
        url.origin !== window.location.origin ||
        url.pathname === window.location.pathname
      ) {
        return;
      }
      event.preventDefault();
      setHref(url.pathname + url.search + url.hash);
    };

    window.addEventListener("beforeunload", warn);
    window.addEventListener("click", catch_link, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("click", catch_link, true);
    };
  }, [has_cart]);

  return (
    <AlertWindow
      isOpen={href !== null}
      onClose={() => setHref(null)}
      onConfirm={() => {
        if (href) router.push(href);
        setHref(null);
      }}
      title="Leave this sale?"
      description={`The cart isn't saved. ${plural(units, "item")} will be lost.`}
      confirmText="Leave"
      cancelText="Stay here"
    />
  );
}
