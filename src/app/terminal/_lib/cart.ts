// The arithmetic and lookups behind the till, kept apart from the screen.

import { format_money } from "@/lib/format";
import { round_money } from "@/lib/sale-rules";

export type TerminalProduct = {
  id: string;
  name: string;
  sku: string;
  price: number;
  cost_price: number;
  stock_qty: number;
  image: string | null;
};

/** What the cart remembers. Everything else is read from the product list. */
export type CartEntry = {
  product: TerminalProduct;
  quantity: number;
  /** The price settled on at the till, which may differ from the listed one. */
  price: number;
};

export type TerminalLine = {
  id: string;
  name: string;
  sku: string;
  image: string | null;
  quantity: number;
  price: number;
  listed_price: number;
  cost: number;
  stock: number;
  total: number;
  /** False once someone deletes the product while it is in the cart. */
  in_shop: boolean;
};

const MAX_HITS = 8;

/**
 * Joins the cart to the current product list, so stock and cost are always the
 * latest ones the server sent and never a copy from when the item was added.
 */
export function build_lines(
  cart: CartEntry[],
  products: TerminalProduct[],
): TerminalLine[] {
  const by_id = new Map(products.map((product) => [product.id, product]));

  return cart.map((entry) => {
    const current = by_id.get(entry.product.id);
    const product = current ?? entry.product;
    return {
      id: product.id,
      name: product.name,
      sku: product.sku,
      image: product.image,
      quantity: entry.quantity,
      price: entry.price,
      listed_price: round_money(product.price),
      cost: round_money(product.cost_price),
      stock: product.stock_qty,
      total: round_money(entry.quantity * entry.price),
      in_shop: current !== undefined,
    };
  });
}

/** Adds up the cart the same way submitSale does, so both reach one figure. */
export function cart_total(lines: TerminalLine[]) {
  return round_money(
    lines.reduce((sum, line) => sum + line.quantity * line.price, 0),
  );
}

/** Why a line can't be sold as it stands, or null when it can. */
export function line_problem(line: TerminalLine) {
  if (!line.in_shop) {
    return `${line.name} is no longer in the shop. Remove it to continue.`;
  }
  if (line.stock <= 0) {
    return `${line.name} is out of stock. Remove it to continue.`;
  }
  if (line.quantity > line.stock) {
    return `Only ${line.stock} ${line.name} in stock. Lower the quantity.`;
  }
  if (line.price < line.cost) {
    return `${line.name} is below its cost of ${format_money(line.cost)}. Raise the price.`;
  }
  return null;
}

// A 12-digit UPC and the same number with a 0 in front are one barcode, and
// scanners differ in which of the two they send.
function drop_upc_zero(code: string) {
  return /^0\d{12}$/.test(code) ? code.slice(1) : code;
}

/** The product with exactly this code, however the scanner cased it. */
export function find_by_sku(products: TerminalProduct[], code: string) {
  const wanted = code.trim().toLowerCase();
  if (wanted === "") return undefined;

  return (
    products.find((product) => product.sku.toLowerCase() === wanted) ??
    products.find(
      (product) =>
        drop_upc_zero(product.sku.toLowerCase()) === drop_upc_zero(wanted),
    )
  );
}

/**
 * Best matches for what was typed: the exact SKU, then names that start with
 * it, then anything containing every word.
 */
export function search_products(products: TerminalProduct[], query: string) {
  const term = query.trim().toLowerCase();
  if (term === "") return [];

  const words = term.split(/\s+/);
  const exact = find_by_sku(products, term);
  const starts: TerminalProduct[] = [];
  const contains: TerminalProduct[] = [];

  for (const product of products) {
    if (product === exact) continue;
    const name = product.name.toLowerCase();
    const text = `${name} ${product.sku.toLowerCase()}`;
    if (name.startsWith(term)) starts.push(product);
    else if (words.every((word) => text.includes(word))) contains.push(product);
  }

  return [...(exact ? [exact] : []), ...starts, ...contains].slice(0, MAX_HITS);
}

/**
 * Reads a typed amount, or null when it isn't one. Commas only count between
 * thousands, so "12,50" is refused instead of becoming 1,250. Amounts of a
 * million and up are refused too: a number that long is a barcode scanned into
 * the wrong box.
 */
export function parse_money(text: string) {
  const typed = text.trim().replace(/^\$\s*/, "");
  if (!/\d/.test(typed)) return null;
  if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d*)?$/.test(typed)) return null;

  const amount = round_money(Number(typed.replaceAll(",", "")));
  return amount < 1_000_000 ? amount : null;
}
