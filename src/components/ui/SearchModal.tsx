"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { format_money } from "@/lib/format";
import { useSearch } from "@/lib/use-search";
import { useReturnFocus } from "@/lib/use-return-focus";
import type { CustomerHit } from "@/app/api/customers/route";
import { Avatar, ProductThumb } from "./avatar";
import { StockBadge } from "./status-badge";

type ProductHit = {
  id: string;
  name: string;
  image: string;
  price: number;
  sku: string;
  stock_qty: number;
};

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Finds a product or a customer from anywhere. Opened with Ctrl+K. */
export default function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const { remember, give_back } = useReturnFocus();

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-overlay duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={remember}
          onCloseAutoFocus={give_back}
          className="fixed top-[10vh] left-1/2 z-50 flex max-h-[75vh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 flex-col overflow-hidden rounded-2xl border border-border bg-popover shadow-panel duration-150 focus-visible:outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0"
        >
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          {/* Unmounts with the dialog, so every search starts empty. */}
          <SearchPanel onClose={onClose} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SearchPanel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);

  const products = useSearch<ProductHit>("/api/products", query);
  const customers = useSearch<CustomerHit>("/api/customers", query);

  const term = query.trim();
  const product_hits = products.items.slice(0, 6);
  const customer_hits = customers.items.slice(0, 5);
  const links = [
    ...product_hits.map((product) => `/inventory/${product.id}`),
    ...customer_hits.map((customer) => `/customers/${customer.id}`),
  ];
  const loading = products.loading || customers.loading;
  const failed = products.failed || customers.failed;
  const active = Math.min(selected, links.length - 1);

  const handle_key = (event: React.KeyboardEvent) => {
    if (links.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelected((active + 1) % links.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelected((active - 1 + links.length) % links.length);
    } else if (event.key === "Enter" && !loading) {
      event.preventDefault();
      router.push(links[active]);
      onClose();
    }
  };

  const row = (index: number) => ({
    id: `search-hit-${index}`,
    role: "option",
    "aria-selected": index === active,
    tabIndex: -1,
    href: links[index],
    onClick: onClose,
    onMouseMove: () => setSelected(index),
    className: cn(
      "flex h-14 items-center gap-3 rounded-lg px-2.5",
      index === active && "bg-muted",
    ),
  });

  return (
    <>
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-4">
        {term && loading ? (
          <Loader2 className="size-4.5 shrink-0 animate-spin text-faint" />
        ) : (
          <Search className="size-4.5 shrink-0 text-faint" aria-hidden />
        )}
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelected(0);
          }}
          onKeyDown={handle_key}
          placeholder="Product, SKU, customer or phone"
          aria-label="Search products and customers"
          role="combobox"
          aria-expanded={links.length > 0}
          aria-controls="search-hits"
          aria-activedescendant={
            links.length > 0 ? `search-hit-${active}` : undefined
          }
          autoComplete="off"
          spellCheck={false}
          className="h-full w-full min-w-0 bg-transparent text-base placeholder:text-faint focus-visible:outline-none"
        />
      </div>

      <div
        id="search-hits"
        role="listbox"
        aria-label="Results"
        className={cn(
          "min-h-0 overflow-y-auto p-1.5 transition-opacity duration-150",
          loading && links.length > 0 && "opacity-60",
        )}
      >
        {product_hits.length > 0 && (
          <div role="group" aria-label="Products">
            <p className="px-2.5 pt-2 pb-1 text-xs text-faint">Products</p>
            {product_hits.map((product, index) => {
              const { href, ...props } = row(index);
              return (
                <Link key={product.id} href={href} {...props}>
                  <ProductThumb
                    name={product.name}
                    image={product.image}
                    size={36}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {product.name}
                    </span>
                    <span className="block truncate font-mono text-xs text-faint">
                      {product.sku}
                    </span>
                  </span>
                  <StockBadge qty={product.stock_qty} />
                  <span className="w-18 text-right tabular-nums">
                    {format_money(product.price)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        {customer_hits.length > 0 && (
          <div role="group" aria-label="Customers">
            <p className="px-2.5 pt-2 pb-1 text-xs text-faint">Customers</p>
            {customer_hits.map((customer, i) => {
              const { href, ...props } = row(product_hits.length + i);
              return (
                <Link key={customer.id} href={href} {...props}>
                  <Avatar name={customer.name} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {customer.name}
                    </span>
                    <span className="block truncate text-xs text-faint tabular-nums">
                      {customer.phone}
                    </span>
                  </span>
                  {customer.balance > 0 && (
                    <span className="text-right text-danger tabular-nums">
                      Owes {format_money(customer.balance)}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}

        {links.length === 0 && (
          <p className="px-4 py-8 text-center text-muted-foreground">
            {term === ""
              ? "Type a product name, SKU, customer name or phone number."
              : loading
                ? "Searching…"
                : failed
                  ? "Search isn't answering. Check the connection and try again."
                  : `Nothing matches "${term}".`}
          </p>
        )}
      </div>
    </>
  );
}
