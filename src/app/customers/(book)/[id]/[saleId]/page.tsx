import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PageBody from "@/components/PageBody";
import { Button } from "@/components/ui/button";
import SaleReceipt from "@/app/sales/_components/SaleReceipt";
import { receipt_number } from "@/lib/format";
import SalePayments from "../../../_components/SalePayments";
import { get_sale_with_payments } from "../../../queries";

export default async function CustomerSalePage({
  params,
}: {
  params: Promise<{ id: string; saleId: string }>;
}) {
  const { id, saleId } = await params;
  const result = await get_sale_with_payments(saleId);
  if (!result || result.sale.customer_id !== id) notFound();

  const { sale, payments } = result;
  const back_label = `Back to ${sale.customer_name ?? "the customer"}`;

  return (
    <PageBody>
      {/* Small screens have both of these in the page header. */}
      <div className="flex items-center gap-1.5 max-lg:hidden">
        <Button variant="ghost" size="icon-sm" className="-ml-2" asChild>
          <Link
            href={`/customers/${id}`}
            aria-label={back_label}
            title={back_label}
          >
            <ArrowLeft aria-hidden />
          </Link>
        </Button>
        <h2 className="text-lg font-medium">
          Sale <span className="font-mono">{receipt_number(sale.id)}</span>
        </h2>
      </div>

      <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <SaleReceipt sale={sale} />
        <SalePayments
          sale={{
            id: sale.id,
            total_amount: sale.total_amount,
            amount_paid: sale.amount_paid,
            remaining: sale.remaining,
            customer_name: sale.customer_name,
          }}
          payments={payments}
        />
      </div>
    </PageBody>
  );
}
