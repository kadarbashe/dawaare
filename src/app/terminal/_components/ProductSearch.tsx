"use client";

import { useId, useState, type RefObject } from "react";
import { Search } from "lucide-react";
import toast from "react-hot-toast";
import { ProductThumb } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { format_money } from "@/lib/format";
import { is_low_stock_qty } from "@/lib/sale-rules";
import { cn } from "@/lib/utils";
import { useTerminal } from "../_context/TerminalContext";
import {
  find_by_sku,
  search_products,
  type TerminalProduct,
} from "../_lib/cart";

/**
 * Finds a product by name or SKU and puts it in the cart. Barcode guns use it
 * too: they type the code and press Enter faster than any list can keep up.
 */
export default function ProductSearch({
  inputRef,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const { products, addProduct } = useTerminal();
  const list_id = useId();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const term = query.trim();
  const hits = search_products(products, query);
  const active = Math.min(selected, hits.length - 1);
  const showing = open && term !== "";
  const option_id = (index: number) => `${list_id}-${index}`;

  const clear = () => {
    setQuery("");
    setSelected(0);
  };

  const add = (product: TerminalProduct) => {
    const reason = addProduct(product);
    if (reason) {
      toast.error(reason, { id: "till" });
      // Selected, so the next scan replaces it instead of adding to its end.
      inputRef.current?.select();
      return;
    }
    setAnnouncement(`${product.name} added to the cart`);
    clear();
    inputRef.current?.focus();
  };

  const move_to = (index: number) => {
    setSelected(index);
    document
      .getElementById(option_id(index))
      ?.scrollIntoView({ block: "nearest" });
  };

  const handle_key = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (query !== "") {
        event.preventDefault();
        clear();
      }
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (hits.length === 0) return;
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      move_to((active + step + hits.length) % hits.length);
      return;
    }

    if (event.key !== "Enter" || event.ctrlKey || event.metaKey) return;
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();

    // Read from the box itself: a barcode gun can press Enter before the last
    // characters have made it into state.
    const typed = event.currentTarget.value;
    if (typed.trim() === "") return;

    const product =
      find_by_sku(products, typed) ??
      (typed === query ? hits[active] : search_products(products, typed)[0]);

    if (product) {
      add(product);
    } else {
      toast.error(`No product matches "${typed.trim()}"`, { id: "till" });
      event.currentTarget.select();
    }
  };

  return (
    <div className="relative min-w-0 flex-1">
      <Input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-label="Search products by name or SKU"
        aria-autocomplete="list"
        aria-expanded={showing && hits.length > 0}
        aria-controls={list_id}
        aria-activedescendant={
          showing && hits.length > 0 ? option_id(active) : undefined
        }
        placeholder="Product name or SKU"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="done"
        boxClassName="h-12 text-base"
        lead={<Search aria-hidden />}
        trail={<Kbd className="max-lg:hidden">F10</Kbd>}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setSelected(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={handle_key}
      />

      <p role="status" className="sr-only">
        {announcement}
      </p>

      <div
        // Pressing a result must not take the focus, or the blur would close
        // the list before the click lands.
        onMouseDown={(event) => event.preventDefault()}
        className={cn(
          "absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-border bg-popover shadow-panel",
          !showing && "hidden",
        )}
      >
        <div
          id={list_id}
          role="listbox"
          aria-label="Matching products"
          className="max-h-[min(29rem,55dvh)] overflow-y-auto p-1.5 empty:hidden"
        >
          {hits.map((product, index) => {
            const out = product.stock_qty <= 0;
            return (
              <div
                key={product.id}
                id={option_id(index)}
                role="option"
                aria-selected={index === active}
                aria-disabled={out || undefined}
                onClick={() => add(product)}
                onMouseMove={() => setSelected(index)}
                className={cn(
                  "flex min-h-14 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5",
                  index === active && "bg-muted",
                )}
              >
                <ProductThumb
                  name={product.name}
                  image={product.image}
                  size={36}
                  className={cn(out && "opacity-50")}
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block truncate font-medium",
                      out && "text-faint",
                    )}
                  >
                    {product.name}
                  </span>
                  <span className="block truncate font-mono text-xs text-faint">
                    {product.sku}
                  </span>
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <span className={cn("block", out && "text-faint")}>
                    {format_money(product.price)}
                  </span>
                  <span
                    className={cn(
                      "block text-xs",
                      out
                        ? "text-danger"
                        : is_low_stock_qty(product.stock_qty)
                          ? "text-warning"
                          : "text-faint",
                    )}
                  >
                    {out ? "Out of stock" : `${product.stock_qty} in stock`}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
        {hits.length === 0 && (
          <p className="px-4 py-6 text-center text-muted-foreground">
            No product matches &quot;{term}&quot;.
          </p>
        )}
      </div>
    </div>
  );
}
