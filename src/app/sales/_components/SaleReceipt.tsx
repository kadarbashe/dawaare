import Link from "next/link";
import { Receipt, ReceiptLine, ReceiptRule } from "@/components/Receipt";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  format_date,
  format_date_time,
  format_money,
  payment_label,
  receipt_number,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { due_status } from "@/utils/helpers";
import type { SaleRow } from "../queries";

/** One sale as its till receipt. */
export default function SaleReceipt({ sale }: { sale: SaleRow }) {
  const owes = sale.remaining > 0;
  const due = due_status(sale.repayment_date);

  return (
    <Receipt>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-base font-medium">Dawaare</p>
          <p className="mt-1 font-mono text-sm">{receipt_number(sale.id)}</p>
          <p className="text-muted-foreground">
            {format_date_time(sale.created_at)}
          </p>
        </div>
        <StatusBadge status={sale.status} />
      </div>

      <ReceiptRule />

      <dl>
        <Detail label="Seller">
          {/* Staff names are saved in lower case. */}
          {sale.seller_name ? (
            <span className="capitalize">{sale.seller_name}</span>
          ) : (
            "Not recorded"
          )}
        </Detail>
        <Detail label="Customer">
          {sale.customer_id ? (
            <Link
              href={`/customers/${sale.customer_id}`}
              className="text-primary-text underline-offset-4 hover:underline"
            >
              {sale.customer_name}
            </Link>
          ) : (
            "Walk-in"
          )}
        </Detail>
        <Detail label="Payment method">
          {payment_label(sale.payment_method)}
        </Detail>
      </dl>

      <ReceiptRule />

      <ul className="flex flex-col gap-2">
        {sale.items.map((item) => (
          <li
            key={item.id}
            className="flex items-baseline justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="break-words">{item.name}</p>
              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                {item.quantity} × {format_money(item.unit_price)}
              </p>
            </div>
            <span className="shrink-0 font-mono tabular-nums">
              {format_money(item.total_price)}
            </span>
          </li>
        ))}
      </ul>

      <ReceiptRule />

      <ReceiptLine
        label="Total"
        value={format_money(sale.total_amount)}
        strong
      />
      <ReceiptLine label="Paid" value={format_money(sale.amount_paid)} />
      <ReceiptLine
        label="Left to pay"
        value={
          <span className={cn(owes && "font-medium text-danger")}>
            {format_money(sale.remaining)}
          </span>
        }
      />
      {owes && (
        <dl>
          <Detail label="Pay back by">
            {format_date(sale.repayment_date)},{" "}
            <span className={cn(due.late && "text-danger")}>{due.text}</span>
          </Detail>
        </dl>
      )}

      {sale.notes && (
        <>
          <ReceiptRule />
          <p className="text-muted-foreground">Notes</p>
          <p className="mt-1 break-words whitespace-pre-wrap">{sale.notes}</p>
        </>
      )}
    </Receipt>
  );
}

/** Like ReceiptLine, but for words, which don't take the figures' type. */
function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-0.5">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right break-words">{children}</dd>
    </div>
  );
}
