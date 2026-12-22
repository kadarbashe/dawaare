"use client";

import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import ButtonAddProduct from "@/components/buttonAddProduct";
import SimpleDropdown from "@/components/ui/SimpleDropdown";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Pager } from "@/components/ui/table";
import { plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ItemsCategory, ProductWithSalesCount } from "@/utils/types";
import {
  inventory_url,
  PAGE_SIZE,
  sort_options,
  stock_options,
  type InventoryFilters,
  type SortOrder,
} from "../filters";
import { category_label } from "../labels";
import ProductList from "./ProductList";

const no_filters = { q: "", stock: "all", category: "" } as const;

/** The product list with its search, filters and pages, all kept in the URL. */
export default function InventoryClient({
  products,
  product_count,
  total,
  filters,
  categories,
  is_admin,
}: {
  products: ProductWithSalesCount[];
  /** Every product in the shop, whatever the filters. */
  product_count: number;
  /** Products that match the filters, on all pages. */
  total: number;
  filters: InventoryFilters;
  categories: ItemsCategory[];
  is_admin: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // The controls show the new choice at once, while the list catches up.
  const [chosen, setChosen] = useOptimistic(filters);
  // What is in the search box, until the list for it arrives.
  const [typed, setTyped] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const search_box = useRef<HTMLInputElement>(null);
  const term = typed ?? chosen.q;

  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (changes: Partial<InventoryFilters>, replace = false) => {
    clearTimeout(timer.current);
    // Any change starts again at page 1, unless it is the page that changes.
    const next = { ...chosen, q: term, page: 1, ...changes };
    const url = inventory_url(next);

    startTransition(() => {
      setChosen(next);
      // Takes effect together with the new list, so letters typed while it
      // loads stay in the box.
      setTyped(null);
      if (replace) router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    });
  };

  const search = (value: string) => {
    setTyped(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => go({ q: value }, true), 250);
  };

  if (product_count === 0) {
    return (
      <Card>
        <EmptyState
          title="No products yet"
          body="Add what you sell, with its price and how many you have. Then it can be sold in the terminal."
          action={
            <ButtonAddProduct categories={categories} is_admin={is_admin} />
          }
        />
      </Card>
    );
  }

  const is_filtered =
    chosen.q.trim() !== "" || chosen.stock !== "all" || chosen.category !== "";

  return (
    <Card className="@container">
      <div className="border-b border-border px-5 pt-4 pb-3">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            ref={search_box}
            boxClassName="flex-1 basis-60"
            lead={<Search aria-hidden />}
            trail={
              term !== "" && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="-mr-1.5"
                  aria-label="Clear the search"
                  onClick={() => {
                    go({ q: "" }, true);
                    search_box.current?.focus();
                  }}
                >
                  <X aria-hidden />
                </Button>
              )
            }
            value={term}
            onChange={(event) => search(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") go({}, true);
            }}
            placeholder="Name or SKU"
            aria-label="Search products by name or SKU"
            autoComplete="off"
            enterKeyHint="search"
          />
          <Segmented
            label="Stock"
            options={stock_options}
            value={chosen.stock}
            onChange={(stock) => go({ stock })}
          />
          <SimpleDropdown
            label="Category"
            options={[
              { value: "", label: "All categories" },
              ...categories.map((category) => ({
                value: category.name,
                label: category_label(category.name),
              })),
            ]}
            value={chosen.category}
            onChange={(category) => go({ category })}
            className="w-auto max-w-56 min-w-36 max-sm:flex-1"
          />
          <SimpleDropdown
            label="Sort by"
            options={sort_options}
            value={chosen.sort}
            onChange={(sort) => go({ sort: sort as SortOrder })}
            className="w-auto min-w-36 max-sm:flex-1"
          />
        </div>

        <div className="mt-2 flex min-h-6 items-center gap-2 text-faint">
          <p aria-live="polite">
            {is_filtered
              ? plural(total, "product matches", "products match")
              : plural(total, "product")}
          </p>
          {is_filtered && (
            <Button
              variant="link"
              size="xs"
              className="text-sm"
              onClick={() => go(no_filters)}
            >
              Clear filters
            </Button>
          )}
        </div>
      </div>

      <div
        className={cn(
          "transition-opacity duration-150 ease-soft",
          pending && "opacity-60",
        )}
        aria-busy={pending}
      >
        {products.length === 0 ? (
          <EmptyState
            title="No products match"
            body="Try a shorter name, or clear the filters to see everything."
            action={
              <Button variant="outline" onClick={() => go(no_filters)}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <ProductList
            products={products}
            categories={categories}
            is_admin={is_admin}
          />
        )}
      </div>

      <Pager
        page={chosen.page}
        page_size={PAGE_SIZE}
        total={total}
        onPage={(page) => go({ page })}
        pending={pending}
      />
    </Card>
  );
}
