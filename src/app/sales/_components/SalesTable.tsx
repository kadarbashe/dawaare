"use client";

import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { shop_day_key } from "@/lib/dates";
import {
  format_day,
  format_money,
  format_time,
  payment_label,
  plural,
} from "@/lib/format";
import { items_label } from "@/utils/helpers";
import type { DayTotals, SaleRow } from "../queries";

/** Sales arrive newest first, so each day is one unbroken run. */
function group_by_day(sales: SaleRow[]) {
  const days: { key: string; sales: SaleRow[] }[] = [];
  for (const sale of sales) {
    const key = shop_day_key(sale.created_at);
    const day = days.at(-1);
    if (day?.key === key) day.sales.push(sale);
    else days.push({ key, sales: [sale] });
  }
  return days;
}

export default function SalesTable({
  sales,
  day_totals,
  onOpen,
}: {
  sales: SaleRow[];
  day_totals: DayTotals;
  onOpen: (sale_id: string) => void;
}) {
  return (
    <Table>
      <THead>
        <tr>
          <TH className="max-md:hidden">Time</TH>
          <TH className="max-md:pl-5">Items</TH>
          <TH className="max-md:hidden">Customer</TH>
          <TH className="max-xl:hidden">Seller</TH>
          <TH className="max-xl:hidden">Payment</TH>
          <TH className="max-md:hidden">Status</TH>
          <TH numeric>Total</TH>
        </tr>
      </THead>

      {group_by_day(sales).map((day) => {
        const totals = day_totals[day.key];
        return (
          <TBody key={day.key} className="border-t border-border">
            <tr>
              <th
                scope="rowgroup"
                colSpan={7}
                className="h-9 bg-muted/60 px-5 font-normal"
              >
                <span className="flex items-center justify-between gap-4">
                  <span className="font-medium">
                    {format_day(day.sales[0].created_at)}
                  </span>
                  {totals && (
                    <span className="text-muted-foreground tabular-nums">
                      {plural(totals.count, "sale")},{" "}
                      {format_money(totals.total)}
                    </span>
                  )}
                </span>
              </th>
            </tr>
            {day.sales.map((sale) => (
              <SaleTableRow key={sale.id} sale={sale} onOpen={onOpen} />
            ))}
          </TBody>
        );
      })}
    </Table>
  );
}

function SaleTableRow({
  sale,
  onOpen,
}: {
  sale: SaleRow;
  onOpen: (sale_id: string) => void;
}) {
  const customer = sale.customer_name ?? "Walk-in";
  const time = format_time(sale.created_at);

  return (
    // The button in the main cell has no handler of its own: its click, from
    // the mouse or the keyboard, comes up to the row.
    <TR interactive onClick={() => onOpen(sale.id)}>
      <TD className="whitespace-nowrap text-muted-foreground tabular-nums max-md:hidden">
        {time}
      </TD>
      <TD className="w-full max-w-0 max-md:pl-5">
        <button
          type="button"
          aria-haspopup="dialog"
          className="block max-w-full truncate rounded-md text-left font-medium"
        >
          {items_label(sale.items.map((item) => item.name))}
        </button>
        <span className="block truncate text-muted-foreground md:hidden">
          {customer}, {time}
        </span>
      </TD>
      <TD className="max-md:hidden">
        <span
          className={
            sale.customer_name
              ? "block max-w-44 truncate"
              : "text-muted-foreground"
          }
        >
          {customer}
        </span>
      </TD>
      <TD className="max-xl:hidden">
        <span className="block max-w-40 truncate text-muted-foreground">
          {sale.seller_name ? (
            <span className="capitalize">{sale.seller_name}</span>
          ) : (
            "Not recorded"
          )}
        </span>
      </TD>
      <TD className="whitespace-nowrap text-muted-foreground max-xl:hidden">
        {payment_label(sale.payment_method)}
      </TD>
      <TD className="max-md:hidden">
        <StatusBadge status={sale.status} />
      </TD>
      <TD numeric>
        <span className="block font-medium">
          {format_money(sale.total_amount)}
        </span>
        {sale.remaining > 0 && (
          <span className="block text-danger">
            {format_money(sale.remaining)} left
          </span>
        )}
        <StatusBadge status={sale.status} className="mt-1 md:hidden" />
      </TD>
    </TR>
  );
}
