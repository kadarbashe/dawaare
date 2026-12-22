"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead } from "@/components/ui/table";
import {
  format_date,
  format_money,
  format_time,
  payment_label,
} from "@/lib/format";
import type { Payment } from "../queries";
import RepayDebtModal from "./RepayDebtModal";

/** Every payment on one sale, and the way to add the next. */
export default function SalePayments({
  sale,
  payments,
}: {
  sale: {
    id: string;
    total_amount: number;
    amount_paid: number;
    remaining: number;
    customer_name: string | null;
  };
  payments: Payment[];
}) {
  const [is_paying, setIsPaying] = useState(false);
  const has_running_balance = payments.every((payment) => payment.left !== null);

  return (
    <Card>
      <CardHeader
        title="Payments"
        note={`${format_money(sale.amount_paid)} of ${format_money(sale.total_amount)} paid`}
        action={
          sale.remaining > 0 && (
            <Button variant="outline" onClick={() => setIsPaying(true)}>
              Record payment
            </Button>
          )
        }
      />

      {payments.length === 0 ? (
        <EmptyState
          className="border-t border-border py-10"
          title="Nothing paid yet"
          body="Payments are listed here with the date and how they were made."
        />
      ) : (
        <Table>
          <THead className="border-t border-border">
            <tr>
              <TH>Date</TH>
              <TH className="@max-lg:hidden">Method</TH>
              <TH numeric>Amount</TH>
              {has_running_balance && <TH numeric>Left after</TH>}
            </tr>
          </THead>
          <TBody>
            {payments.map((payment) => (
              <tr key={payment.id}>
                <TD>
                  <span className="block">{format_date(payment.paid_at)}</span>
                  <span className="block text-muted-foreground">
                    {payment.at_sale
                      ? "At the sale"
                      : format_time(payment.paid_at)}
                    <span className="@lg:hidden">
                      , {payment_label(payment.method)}
                    </span>
                  </span>
                </TD>
                <TD className="@max-lg:hidden">
                  {payment_label(payment.method)}
                </TD>
                <TD numeric>{format_money(payment.amount)}</TD>
                {payment.left !== null && (
                  <TD numeric className="text-muted-foreground">
                    {format_money(payment.left)}
                  </TD>
                )}
              </tr>
            ))}
          </TBody>
        </Table>
      )}

      <RepayDebtModal
        isOpen={is_paying && sale.remaining > 0}
        onClose={() => setIsPaying(false)}
        sale={sale}
      />
    </Card>
  );
}
