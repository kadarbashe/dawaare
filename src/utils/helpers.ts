import { shop_day_key, shop_now } from "@/lib/dates";
import { plural } from "@/lib/format";
import type { SaleRecord, SaleRow } from "@/app/sales/queries";

export function format_sale_row(s: SaleRecord): SaleRow {
  return {
    id: s.id,
    created_at: s.created_at,
    total_amount: s.total_amount,
    amount_paid: s.amount_paid,
    remaining: s.remaining,
    status: s.status,
    payment_method: s.payment_method,
    repayment_date: s.repayment_date,
    notes: s.notes,
    customer_name: s.customer?.name ?? null,
    customer_id: s.customer?.id ?? null,
    seller_name: s.seller?.name ?? null,
    repayments_count: s._count.repayments,
    items: s.sale_items.map((si) => ({
      id: si.id,
      quantity: si.quantity,
      unit_price: si.unit_price,
      total_price: si.total_price,
      name: si.product_name || si.product.name,
    })),
  };
}

/** "Tecno Spark 20 and 2 more" */
export function items_label(names: string[]) {
  if (names.length === 0) return "No items";
  if (names.length === 1) return names[0];
  return `${names[0]} and ${names.length - 1} more`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * How far off a repayment date is, counted in whole days on the shop's
 * calendar. The text reads on after a date: "12 Dec 2026, 3 days late".
 */
export function due_status(repayment_date: Date | string) {
  const days_left = Math.round(
    (Date.parse(shop_day_key(repayment_date)) -
      Date.parse(shop_now().format("YYYY-MM-DD"))) /
      DAY_MS,
  );

  if (days_left < 0) return { late: true, text: `${plural(-days_left, "day")} late` };
  if (days_left === 0) return { late: false, text: "today" };
  if (days_left === 1) return { late: false, text: "tomorrow" };
  return { late: false, text: `in ${plural(days_left, "day")}` };
}
