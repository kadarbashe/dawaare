"use client";

import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/ui/status-badge";
import { Pager, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { format_count, format_date_time, format_money } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ProductSale = {
  id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  sale: {
    id: string;
    created_at: Date;
    status: string;
    customer: { name: string } | null;
  };
};

/**
 * The sales one product was part of, newest first. The columns follow the
 * width of the card around the table (its @container).
 */
export default function RecentSales({
  product_id,
  sales,
  page,
  page_size,
  total,
}: {
  product_id: string;
  sales: ProductSale[];
  /** Counts from 1. */
  page: number;
  page_size: number;
  total: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [chosen_page, setChosenPage] = useOptimistic(page);

  const go_to = (next: number) => {
    startTransition(() => {
      setChosenPage(next);
      router.push(
        next === 1
          ? `/inventory/${product_id}`
          : `/inventory/${product_id}?page=${next}`,
        { scroll: false },
      );
    });
  };

  return (
    <>
      <div
        className={cn(
          "border-t border-border transition-opacity duration-150 ease-soft",
          pending && "opacity-60",
        )}
        aria-busy={pending}
      >
        <Table>
          <THead>
            <tr>
              <TH>Date</TH>
              <TH className="@max-xl:hidden">Customer</TH>
              <TH numeric className="@max-xl:hidden">
                Quantity
              </TH>
              <TH numeric className="@max-2xl:hidden">
                Unit price
              </TH>
              <TH numeric className="@max-xl:pr-5">
                Total
              </TH>
              <TH className="@max-xl:hidden">Status</TH>
            </tr>
          </THead>
          <TBody>
            {sales.map(({ sale, ...item }) => {
              const customer = sale.customer?.name ?? "Walk-in";
              return (
                <TR
                  key={item.id}
                  className="transition-colors duration-150 ease-soft hover:bg-muted/60"
                >
                  <TD className="@xl:whitespace-nowrap">
                    <Link
                      href={`/sales?sale=${sale.id}`}
                      className="text-primary-text underline-offset-4 hover:underline"
                    >
                      {format_date_time(sale.created_at)}
                    </Link>
                    {/* Phones have no room for these columns. */}
                    <span className="block text-faint @xl:hidden">
                      {customer}, {format_count(item.quantity)} sold
                    </span>
                  </TD>
                  <TD className="w-full max-w-0 truncate @max-xl:hidden">
                    {customer}
                  </TD>
                  <TD numeric className="@max-xl:hidden">
                    {format_count(item.quantity)}
                  </TD>
                  <TD
                    numeric
                    className="text-muted-foreground @max-2xl:hidden"
                  >
                    {format_money(item.unit_price)}
                  </TD>
                  <TD numeric className="@max-xl:pr-5">
                    {format_money(item.total_price)}
                    <span className="mt-1 flex justify-end @xl:hidden">
                      <StatusBadge status={sale.status} />
                    </span>
                  </TD>
                  <TD className="@max-xl:hidden">
                    <StatusBadge status={sale.status} />
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      </div>

      <Pager
        page={chosen_page}
        page_size={page_size}
        total={total}
        onPage={go_to}
        pending={pending}
      />
    </>
  );
}
