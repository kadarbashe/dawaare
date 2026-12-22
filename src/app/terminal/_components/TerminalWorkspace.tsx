"use client";

import { useEffect, useRef, useState } from "react";
import { ScanBarcode } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { format_money, plural } from "@/lib/format";
import type { CustomerHit } from "@/app/api/customers/route";
import { TerminalProvider, useTerminal } from "../_context/TerminalContext";
import { find_by_sku, type TerminalProduct } from "../_lib/cart";
import Cart from "./Cart";
import Checkout from "./Checkout";
import LeaveGuard from "./LeaveGuard";
import ProductSearch from "./ProductSearch";
import ScannerPanel from "./ScannerPanel";

export default function TerminalWorkspace({
  products,
  customer,
  exchange_rate,
}: {
  products: TerminalProduct[];
  /** Chosen beforehand, when the sale was started from a customer's page. */
  customer: CustomerHit | null;
  exchange_rate: number | undefined;
}) {
  return (
    <TerminalProvider
      products={products}
      initial_customer={customer}
      exchange_rate={exchange_rate}
    >
      <Workspace />
    </TerminalProvider>
  );
}

// Moving the focus to a text box on a phone opens the keyboard over the cart.
function is_touch_screen() {
  return window.matchMedia("(pointer: coarse)").matches;
}

function Workspace() {
  const { products, lines, total, addProduct } = useTerminal();
  const [scanning, setScanning] = useState(false);
  const [at_checkout, setAtCheckout] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const checkout = useRef<HTMLElement>(null);
  const units = lines.reduce((sum, line) => sum + line.quantity, 0);

  useEffect(() => {
    if (!is_touch_screen()) search.current?.focus();
  }, []);

  useEffect(() => {
    const go_to_search = () => {
      search.current?.focus();
      search.current?.select();
    };

    const handle_key = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const dialog = target?.closest('[role="dialog"], [role="alertdialog"]');
      // The calendar is a dialog too, but a small one that can just close.
      if (dialog && !dialog.matches('[data-slot="popover-content"]')) return;

      if (event.key === "F10") {
        event.preventDefault();
        go_to_search();
      } else if (event.key === "F9") {
        event.preventDefault();
        if (!event.repeat) setScanning((on) => !on);
      } else if (
        // A barcode gun types wherever the focus happens to be, and its Enter
        // would press the button that was clicked last. So typing outside a
        // text box always lands in the search.
        !dialog &&
        event.key.length === 1 &&
        event.key !== " " &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !target?.closest("input, textarea, select, [contenteditable]")
      ) {
        go_to_search();
      }
    };
    window.addEventListener("keydown", handle_key);
    return () => window.removeEventListener("keydown", handle_key);
  }, []);

  // On a small screen the checkout is below the cart. The bar at the bottom
  // stands in for it until it has scrolled well into view.
  useEffect(() => {
    if (!checkout.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setAtCheckout(entry.isIntersecting),
      { rootMargin: "0px 0px -40% 0px" },
    );
    observer.observe(checkout.current);
    return () => observer.disconnect();
  }, []);

  const back_to_search = () => {
    if (!is_touch_screen()) search.current?.focus();
  };

  const handle_codes = (codes: string[]) => {
    const product = codes
      .map((code) => find_by_sku(products, code))
      .find((match) => match !== undefined);

    if (!product) {
      toast.error(`No product has the code ${codes[0]}`, { id: "scan" });
      return;
    }
    const reason = addProduct(product);
    if (reason) {
      toast.error(reason, { id: "scan" });
    } else {
      toast.success(`Added ${product.name}`, { id: "scan" });
    }
  };

  return (
    <>
      <div
        ref={page}
        className="min-h-0 flex-1 scroll-smooth max-lg:overflow-y-auto lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[minmax(0,1fr)]"
      >
        <div className="flex min-w-0 flex-col gap-4 px-4 py-4 md:px-6 md:py-5 lg:min-h-0 lg:pl-8">
          <div className="flex shrink-0 gap-2">
            <ProductSearch inputRef={search} />
            <Button
              variant="outline"
              size="xl"
              className="px-4 text-sm aria-pressed:bg-muted"
              aria-pressed={scanning}
              onClick={() => setScanning(!scanning)}
            >
              <ScanBarcode aria-hidden />
              Scan
              <Kbd className="max-lg:hidden">F9</Kbd>
            </Button>
          </div>

          {scanning && (
            <ScannerPanel
              onCodes={handle_codes}
              onStop={() => setScanning(false)}
            />
          )}

          <Cart onDone={back_to_search} />
        </div>

        <section
          ref={checkout}
          tabIndex={-1}
          aria-label="Checkout"
          className="flex min-w-0 flex-col border-border outline-none max-lg:border-t lg:min-h-0 lg:border-l"
        >
          <Checkout
            onSold={() => {
              page.current?.scrollTo({ top: 0 });
              back_to_search();
            }}
          />
        </section>
      </div>

      {lines.length > 0 && !at_checkout && (
        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-border bg-card px-4 py-3 md:px-6 lg:hidden">
          <p className="min-w-0">
            <span className="block truncate text-lg leading-tight font-medium tabular-nums">
              {format_money(total)}
            </span>
            <span className="block text-xs text-faint">
              {plural(units, "item")}
            </span>
          </p>
          <Button
            size="lg"
            onClick={() => {
              checkout.current?.scrollIntoView({ block: "start" });
              checkout.current?.focus({ preventScroll: true });
            }}
          >
            Go to checkout
          </Button>
        </div>
      )}

      <LeaveGuard units={units} />
    </>
  );
}
