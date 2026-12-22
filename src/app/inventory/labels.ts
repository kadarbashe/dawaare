import { format_money } from "@/lib/format";
import { round_money } from "@/lib/sale-rules";

/** "$15.00, 10%". The percentage is the share of the selling price. */
export function margin_text(price: number, cost: number) {
  const margin = round_money(price - cost);
  if (price <= 0) return format_money(margin);
  return `${format_money(margin)}, ${Math.round((margin / price) * 100)}%`;
}

/** Categories are stored in lower case: "phones" is shown as "Phones". */
export function category_label(name: string) {
  return name.charAt(0).toUpperCase() + name.slice(1);
}
