"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { format_date, format_money, plural } from "@/lib/format";
import { items_label } from "@/utils/helpers";
import DueDate from "./DueDate";
import RepayDebtModal from "./RepayDebtModal";
import RowLink from "./RowLink";

type CustomerSale = {
  id: string;
  created_at: Date;
  total_amount: number;
  remaining: number;
  status: string;
  repayment_date: Date;
  items: string[];
};

/** A customer's sales, newest first: what is still owed, then the rest. */
export default function CustomerSales({
  customer,
  unpaid,
  paid,
}: {
  customer: { id: string; name: string };
  unpaid: CustomerSale[];
  paid: CustomerSale[];
}) {
  const [paying_id, setPayingId] = useState<string | null>(null);
  const paying = unpaid.find((sale) => sale.id === paying_id);

  if (unpaid.length === 0 && paid.length === 0) {
    return (
      <Card>
        <EmptyState
          title="No sales yet"
          body={`What ${customer.name} buys is listed here, with anything left to pay at the top.`}
          action={
            <Button variant="outline" asChild>
              <Link href={`/terminal?customer_id=${customer.id}`}>
                Ring up a sale
              </Link>
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <>
      {unpaid.length > 0 && (
        <Card>
          <CardHeader
            title="Still to pay"
            note={plural(unpaid.length, "sale")}
          />
          <ul className="divide-y divide-border border-t border-border">
            {unpaid.map((sale) => (
              <li
                key={sale.id}
                className="relative flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4 transition-colors duration-150 ease-soft hover:bg-muted/60"
              >
                <div className="min-w-0 flex-1 basis-40">
                  <RowLink
                    href={`/customers/${customer.id}/${sale.id}`}
                    className="block truncate"
                  >
                    {items_label(sale.items)}
                  </RowLink>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
                    <StatusBadge status={sale.status} />
                    <span>{format_date(sale.created_at)}</span>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    <DueDate date={sale.repayment_date} />
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-medium text-danger">
                    {format_money(sale.remaining)} left
                  </p>
                  <p className="text-faint">
                    of {format_money(sale.total_amount)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="relative @max-xl:w-full"
                  onClick={() => setPayingId(sale.id)}
                >
                  Record payment
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {paid.length > 0 && (
        <Card>
          <CardHeader title="Paid in full" note={plural(paid.length, "sale")} />
          <ul className="divide-y divide-border border-t border-border">
            {paid.map((sale) => (
              <li
                key={sale.id}
                className="relative flex items-center justify-between gap-4 px-5 py-3 transition-colors duration-150 ease-soft hover:bg-muted/60"
              >
                <div className="min-w-0">
                  <RowLink
                    href={`/customers/${customer.id}/${sale.id}`}
                    className="block truncate"
                  >
                    {items_label(sale.items)}
                  </RowLink>
                  <p className="text-muted-foreground">
                    {format_date(sale.created_at)}
                  </p>
                </div>
                <p className="shrink-0 tabular-nums">
                  {format_money(sale.total_amount)}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <RepayDebtModal
        isOpen={paying !== undefined}
        onClose={() => setPayingId(null)}
        sale={
          paying
            ? {
                id: paying.id,
                remaining: paying.remaining,
                customer_name: customer.name,
              }
            : null
        }
      />
    </>
  );
}
