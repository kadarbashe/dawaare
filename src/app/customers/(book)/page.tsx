import PageBody from "@/components/PageBody";
import {
  Card,
  CardHeader,
  EmptyState,
  Stat,
  StatStrip,
} from "@/components/ui/card";
import { format_money, plural } from "@/lib/format";
import { round_money } from "@/lib/sale-rules";
import { due_status, items_label } from "@/utils/helpers";
import DueDate from "../_components/DueDate";
import RowLink from "../_components/RowLink";
import { get_open_debts } from "../queries";

export default async function CustomersPage() {
  const debts = await get_open_debts();

  if (debts.length === 0) {
    return (
      <EmptyState
        className="flex-1"
        title="Nobody owes anything"
        body="Sales on credit show up here, the one due first at the top, until they are paid off."
      />
    );
  }

  const late = debts.filter((debt) => due_status(debt.repayment_date).late);
  const owing = new Set(debts.map((debt) => debt.customer?.id ?? debt.id));
  const total_left = (sales: typeof debts) =>
    format_money(
      round_money(sales.reduce((sum, sale) => sum + sale.remaining, 0)),
    );

  return (
    <PageBody>
      <StatStrip>
        <Stat
          label="Total owed"
          value={total_left(debts)}
          note={`By ${plural(owing.size, "customer")}`}
        />
        <Stat
          label="Late"
          value={total_left(late)}
          note={
            late.length > 0
              ? `${plural(late.length, "sale")} past the due date`
              : "Nothing is past its due date"
          }
          tone={late.length > 0 ? "bad" : "plain"}
        />
      </StatStrip>

      <Card>
        <CardHeader title="Open debts" note="The one due first is at the top" />
        <ul className="divide-y divide-border border-t border-border">
          {debts.map((debt) => (
            <li
              key={debt.id}
              className="relative grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-0.5 px-5 py-3 transition-colors duration-150 ease-soft hover:bg-muted/60 @xl:grid-cols-[minmax(0,1fr)_auto_7rem]"
            >
              <div className="min-w-0">
                <RowLink
                  href={
                    debt.customer
                      ? `/customers/${debt.customer.id}/${debt.id}`
                      : `/sales?sale=${debt.id}`
                  }
                  className="block truncate"
                >
                  {debt.customer?.name ?? "Customer removed"}
                </RowLink>
                <p className="truncate text-muted-foreground">
                  {items_label(debt.sale_items.map((i) => i.product_name))}
                </p>
              </div>
              <p className="order-last col-span-2 text-muted-foreground @xl:order-none @xl:col-span-1">
                <DueDate date={debt.repayment_date} />
              </p>
              <p className="text-right font-medium tabular-nums">
                {format_money(debt.remaining)}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </PageBody>
  );
}
