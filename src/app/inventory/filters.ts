export const PAGE_SIZE = 15;

export type StockFilter = "all" | "low stock" | "out of stock";
export type SortOrder = "newest" | "oldest" | "lowest price" | "highest price";

export type InventoryFilters = {
  q: string;
  stock: StockFilter;
  category: string;
  sort: SortOrder;
  /** Counts from 1. */
  page: number;
};

export const stock_options: { value: StockFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "low stock", label: "Low stock" },
  { value: "out of stock", label: "Out of stock" },
];

export const sort_options: { value: SortOrder; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "lowest price", label: "Lowest price" },
  { value: "highest price", label: "Highest price" },
];

type SearchParams = Record<string, string | string[] | undefined>;

function read(params: SearchParams, name: string) {
  const value = params[name];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** Reads the list's filters from the address bar. */
export function read_filters(params: SearchParams): InventoryFilters {
  const filter = read(params, "filter");
  const sort = read(params, "sort");

  return {
    q: read(params, "q"),
    stock:
      stock_options.find((option) => option.value === filter)?.value ?? "all",
    category: read(params, "category"),
    // The order used to be a "filter" value too, so old links keep working.
    sort:
      sort_options.find((option) => option.value === sort)?.value ??
      sort_options.find((option) => option.value === filter)?.value ??
      "newest",
    page: Math.max(1, Number.parseInt(read(params, "page"), 10) || 1),
  };
}

/** The address of a filtered list, leaving out everything at its default. */
export function inventory_url(filters: InventoryFilters) {
  const params = new URLSearchParams();
  if (filters.q.trim() !== "") params.set("q", filters.q);
  if (filters.stock !== "all") params.set("filter", filters.stock);
  if (filters.category !== "") params.set("category", filters.category);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));

  const query = params.toString();
  return query === "" ? "/inventory" : `/inventory?${query}`;
}
