"use client";

import { useEffect, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import toast from "react-hot-toast";
import AlertWindow from "@/components/AlertWindow";
import { ProductThumb } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { format_money, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useTerminal } from "../_context/TerminalContext";
import { find_by_sku, parse_money, type TerminalLine } from "../_lib/cart";

// The cart sits beside the checkout, so its own width decides the layout and
// not the screen's: one row per product when there is room, two when there
// isn't.
const wide_columns =
  "@min-[640px]:grid-cols-[minmax(0,1fr)_7rem_7rem_5.5rem_2rem]";

const line_element_id = (product_id: string) => `cart-line-${product_id}`;

export default function Cart({
  onDone,
}: {
  /** Called when a line is finished with, to go back to the search. */
  onDone: () => void;
}) {
  const { lines, last_added, saving, resetSale } = useTerminal();
  const [confirming, setConfirming] = useState(false);
  const units = lines.reduce((sum, line) => sum + line.quantity, 0);

  useEffect(() => {
    // On a phone the whole page would scroll away from the search and camera.
    if (!last_added || !window.matchMedia("(min-width: 1024px)").matches) return;
    document
      .getElementById(line_element_id(last_added.id))
      ?.scrollIntoView({ block: "nearest" });
  }, [last_added]);

  const clear = () => {
    setConfirming(false);
    resetSale();
    onDone();
  };

  return (
    <Card
      aria-label="Cart"
      inert={saving}
      className={cn(
        "@container flex flex-col transition-opacity duration-150 ease-soft lg:min-h-0 lg:flex-1 lg:overflow-hidden",
        saving && "opacity-60",
      )}
    >
      <CardHeader
        className="shrink-0 px-4 sm:px-5"
        title={
          <>
            Cart
            {units > 0 && (
              <span className="ml-2 text-sm font-normal text-faint">
                {plural(units, "item")}
              </span>
            )}
          </>
        }
        action={
          lines.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="-mr-3"
              onClick={() => (lines.length > 1 ? setConfirming(true) : clear())}
            >
              Clear cart
            </Button>
          )
        }
      />

      {lines.length === 0 ? (
        <EmptyState
          className="flex-1 border-t border-border"
          title="The cart is empty"
          body="Search for a product, press Scan to use the camera, or read a code with a barcode scanner."
        />
      ) : (
        <>
          <div
            aria-hidden
            className={cn(
              "hidden shrink-0 gap-x-3 px-5 pb-2 text-xs text-faint @min-[640px]:grid",
              wide_columns,
            )}
          >
            <span>Product</span>
            <span>Quantity</span>
            <span>Price each</span>
            <span className="text-right">Total</span>
          </div>
          <ul className="divide-y divide-border border-t border-border lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {lines.map((line) => (
              <CartRow key={line.id} line={line} onDone={onDone} />
            ))}
          </ul>
        </>
      )}

      <AlertWindow
        isOpen={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={clear}
        title="Clear the cart?"
        description={`This takes ${lines.length} products off the sale and resets the customer, payment and note.`}
        confirmText="Clear cart"
        cancelText="Keep them"
      />
    </Card>
  );
}

function CartRow({
  line,
  onDone,
}: {
  line: TerminalLine;
  onDone: () => void;
}) {
  const { products, addProduct, setQuantity, setPrice, removeLine } =
    useTerminal();

  // A barcode gun types into whatever has the focus. A whole product code in
  // one of these boxes is the next item, not a quantity or a price.
  const take_scan = (typed: string) => {
    if (typed.trim().length < 6) return false;
    const product = find_by_sku(products, typed);
    if (!product) return false;
    const reason = addProduct(product);
    if (reason) toast.error(reason, { id: "till" });
    return true;
  };

  const refuse = (outcome: string) => {
    toast.error(`That isn't a usable number. ${outcome}.`, { id: "till" });
  };

  const quantity_box = useDraft(
    String(line.quantity),
    (typed) => {
      if (typed.trim() === "" || take_scan(typed)) return;
      const quantity = /^\d{1,5}$/.test(typed.trim()) ? Number(typed) : 0;
      if (quantity > 0) setQuantity(line.id, quantity);
      else refuse(`The quantity stays at ${line.quantity}`);
    },
    onDone,
  );

  const price_box = useDraft(
    line.price.toFixed(2),
    (typed) => {
      if (typed.trim() === "" || take_scan(typed)) return;
      const price = parse_money(typed);
      if (price !== null) setPrice(line.id, price);
      else refuse(`The price stays at ${format_money(line.price)}`);
    },
    onDone,
  );

  const below_cost = line.price < line.cost;
  const over_stock = line.quantity > line.stock;
  const at_limit = line.quantity >= line.stock;
  const quantity_note = `${line.id}-quantity-note`;
  const price_note = `${line.id}-price-note`;

  return (
    <li
      id={line_element_id(line.id)}
      className={cn(
        "grid grid-cols-[7rem_6rem_minmax(0,1fr)] items-start gap-3 px-4 py-4 sm:px-5 @min-[640px]:gap-y-0 @min-[640px]:py-3",
        wide_columns,
      )}
    >
      <div className="col-[1/-1] row-start-1 flex min-h-10 min-w-0 items-center gap-3 pr-10 @min-[640px]:col-[1/2] @min-[640px]:pr-0">
        <ProductThumb name={line.name} image={line.image} />
        <div className="min-w-0">
          <p className="line-clamp-2 font-medium">{line.name}</p>
          <p className="truncate font-mono text-xs text-faint">{line.sku}</p>
          {!line.in_shop && (
            <p className="mt-1 text-xs text-danger">
              No longer in the shop. Remove it to continue.
            </p>
          )}
        </div>
      </div>

      <div className="col-[1/2] row-start-2 @min-[640px]:col-[2/3] @min-[640px]:row-start-1">
        <div
          className={cn(
            "flex h-9 w-28 items-center rounded-lg border border-input bg-card has-[input:focus]:outline-2 has-[input:focus]:outline-offset-2 has-[input:focus]:outline-ring",
            over_stock && "border-danger",
          )}
        >
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`One less ${line.name}`}
            disabled={line.quantity <= 1}
            onClick={() => setQuantity(line.id, line.quantity - 1)}
          >
            <Minus aria-hidden />
          </Button>
          <input
            {...quantity_box}
            inputMode="numeric"
            autoComplete="off"
            aria-label={`Quantity of ${line.name}`}
            aria-invalid={over_stock || undefined}
            aria-describedby={at_limit ? quantity_note : undefined}
            className="h-full w-full min-w-0 bg-transparent text-center tabular-nums focus-visible:outline-none"
          />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`One more ${line.name}`}
            disabled={at_limit}
            onClick={() => setQuantity(line.id, line.quantity + 1)}
          >
            <Plus aria-hidden />
          </Button>
        </div>
        {at_limit && line.in_shop && (
          <p
            id={quantity_note}
            className={cn(
              "mt-1 text-xs",
              over_stock ? "text-danger" : "text-warning",
            )}
          >
            {line.stock > 0 ? `Only ${line.stock} in stock` : "Out of stock"}
          </p>
        )}
      </div>

      <div className="col-[2/3] row-start-2 @min-[640px]:col-[3/4] @min-[640px]:row-start-1">
        <Input
          {...price_box}
          lead="$"
          inputMode="decimal"
          autoComplete="off"
          aria-label={`Price of one ${line.name}`}
          aria-invalid={below_cost || undefined}
          aria-describedby={below_cost ? price_note : undefined}
          className="tabular-nums"
        />
        {below_cost && (
          <p id={price_note} role="alert" className="mt-1 text-xs text-danger">
            Below cost ({format_money(line.cost)})
          </p>
        )}
        {line.price !== line.listed_price && (
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-faint tabular-nums">
            was {format_money(line.listed_price)}
            <button
              type="button"
              aria-label={`Undo the price change on ${line.name}`}
              onClick={() => setPrice(line.id, line.listed_price)}
              className="rounded-md text-primary-text underline-offset-4 hover:underline"
            >
              Undo
            </button>
          </p>
        )}
      </div>

      <p className="col-[3/4] row-start-2 flex h-9 items-center justify-end font-medium tabular-nums @min-[640px]:col-[4/5] @min-[640px]:row-start-1">
        {format_money(line.total)}
      </p>

      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Remove ${line.name} from the cart`}
        className="col-[3/4] row-start-1 mt-0.5 justify-self-end @min-[640px]:col-[5/6]"
        onClick={() => {
          removeLine(line.id);
          onDone();
        }}
      >
        <X aria-hidden />
      </Button>
    </li>
  );
}

/**
 * Props for a box that can be typed in freely. The figure only counts once the
 * cashier presses Enter or leaves the box, and `onCommit` ignores anything
 * unusable, which puts the last good figure back.
 */
function useDraft(
  value: string,
  onCommit: (typed: string) => void,
  onDone: () => void,
) {
  const [draft, setDraft] = useState<string | null>(null);

  return {
    // Lets the checkout shortcut tell these boxes apart.
    "data-draft": "",
    value: draft ?? value,
    onFocus: (event: React.FocusEvent<HTMLInputElement>) => {
      const box = event.currentTarget;
      // A frame later, or the click that focused it would undo the selection.
      requestAnimationFrame(() => box.select());
    },
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      setDraft(event.target.value),
    onBlur: () => {
      if (draft === null) return;
      onCommit(draft);
      setDraft(null);
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Escape") {
        setDraft(null);
      } else if (event.key === "Enter") {
        event.preventDefault();
        event.currentTarget.blur();
        onDone();
      }
    },
  };
}
