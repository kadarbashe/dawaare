import Link from "next/link";
import { notFound } from "next/navigation";
import PageBody from "@/components/PageBody";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Stat, StatStrip } from "@/components/ui/card";
import { format_date, format_money, plural } from "@/lib/format";
import { round_money } from "@/lib/sale-rules";
import { due_status } from "@/utils/helpers";
import CustomerSales from "../../_components/CustomerSales";
import { get_customer } from "../../queries";

export default async function CustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const customer = await get_customer(id);
  if (!customer) notFound();

  const sales = customer.sales.map(({ sale_items, ...sale }) => ({
    ...sale,
    items: sale_items.map((item) => item.product_name),
  }));
  const unpaid = sales.filter((sale) => sale.remaining > 0);
  const late = unpaid.filter((sale) => due_status(sale.repayment_date).late);

  const balance = round_money(unpaid.reduce((sum, s) => sum + s.remaining, 0));
  const bought = round_money(sales.reduce((sum, s) => sum + s.total_amount, 0));
  const paid = round_money(sales.reduce((sum, s) => sum + s.amount_paid, 0));

  let balance_note = "Nothing left to pay";
  if (late.length > 0) balance_note = `${plural(late.length, "sale")} late`;
  else if (unpaid.length > 0) balance_note = `On ${plural(unpaid.length, "sale")}`;

  return (
    <PageBody>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Avatar name={customer.name} size={48} className="text-base" />
          <div className="min-w-0 flex-1">
            {/* On small screens the page header already shows the name. */}
            <h2 className="text-lg font-medium break-words max-lg:hidden">
              {customer.name}
            </h2>
            <a
              href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`}
              className="text-primary-text tabular-nums underline-offset-4 hover:underline"
            >
              {customer.phone}
            </a>
          </div>
          <Button variant="outline" asChild>
            <Link href={`/terminal?customer_id=${customer.id}`}>New sale</Link>
          </Button>
        </div>

        {(customer.email || customer.address || customer.notes) && (
          <dl className="flex flex-wrap gap-x-8 gap-y-3">
            {customer.email && (
              <Detail label="Email">
                <a
                  href={`mailto:${customer.email}`}
                  className="text-primary-text underline-offset-4 hover:underline"
                >
                  {customer.email}
                </a>
              </Detail>
            )}
            {customer.address && (
              <Detail label="Address">{customer.address}</Detail>
            )}
            {customer.notes && <Detail label="Notes">{customer.notes}</Detail>}
          </dl>
        )}
      </div>

      {/* Beside the list there is no room for three in a row until xl. */}
      <StatStrip className="lg:max-xl:grid-flow-row lg:max-xl:grid-cols-2 lg:max-xl:[&>:last-child]:col-span-2">
        <Stat
          label="Balance owed"
          value={format_money(balance)}
          note={balance_note}
          tone={late.length > 0 ? "bad" : "plain"}
        />
        <Stat
          label="Total bought"
          value={format_money(bought)}
          note={
            bought > 0
              ? `${Math.floor((paid / bought) * 100)}% paid so far`
              : undefined
          }
        />
        <Stat
          label="Last purchase"
          value={sales.length > 0 ? format_date(sales[0].created_at) : "None yet"}
          note={
            sales.length > 0 ? `${plural(sales.length, "sale")} in all` : undefined
          }
        />
      </StatStrip>

      <CustomerSales
        customer={{ id: customer.id, name: customer.name }}
        unpaid={unpaid}
        paid={sales.filter((sale) => sale.remaining <= 0)}
      />
    </PageBody>
  );
}

function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="max-w-prose min-w-0">
      <dt className="text-faint">{label}</dt>
      <dd className="break-words whitespace-pre-wrap">{children}</dd>
    </div>
  );
}
