import Link from "next/link";
import FilterButtons from "@/components/FilterButtons";
import PageBody from "@/components/PageBody";
import Topbar from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  EmptyState,
  Stat,
  StatStrip,
} from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  format_count,
  format_day,
  format_money,
  format_time,
  payment_label,
  plural,
} from "@/lib/format";
import { LOW_STOCK_THRESHOLD } from "@/lib/sale-rules";
import {
  get_best_sellers,
  get_dashboard_stats,
  get_recent_debt_clearances,
  get_recent_transactions,
  get_sales_trend,
  type SalesTrend,
} from "./server";
import { SalesTrendChart } from "./SalesTrendChart";

type Period = {
  /** Follows a noun: "Sales today", "Best sellers, last 7 days". */
  suffix: string;
  /** Finishes "Up 12% from ...". */
  before: string;
  /** Names the grey bars, when the chart compares two periods. */
  legend: string;
  chart: string;
  /** Finishes "Nothing sold ...". */
  empty: string;
};

const periods: Record<string, Period> = {
  daily: {
    suffix: " today",
    before: "yesterday",
    legend: "",
    chart: "Sales by day, last 7 days",
    empty: "today",
  },
  weekly: {
    suffix: ", last 7 days",
    before: "the 7 days before",
    legend: "The 7 days before",
    chart: "Sales by day, last 7 days",
    empty: "in the last 7 days",
  },
  monthly: {
    suffix: ", last 30 days",
    before: "the 30 days before",
    legend: "",
    chart: "Sales by day, last 30 days",
    empty: "in the last 30 days",
  },
  all: {
    suffix: ", all time",
    before: "",
    legend: "",
    chart: "Sales by month",
    empty: "yet",
  },
};

/** "Up 12% from yesterday" */
function comparison(current: number, previous: number | null, before: string) {
  if (previous === null) return "Including what is still owed";
  if (previous === 0) return `Nothing sold ${before}`;

  const change = Math.round(((current - previous) / previous) * 100);
  if (change === 0) return `Same as ${before}`;
  return `${change > 0 ? "Up" : "Down"} ${Math.abs(change)}% from ${before}`;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const params = await searchParams;
  const filter = params.filter && params.filter in periods ? params.filter : "daily";
  const period = periods[filter];

  const [stats, trend, best_sellers, transactions, repayments] =
    await Promise.all([
      get_dashboard_stats(filter),
      get_sales_trend(filter),
      get_best_sellers(filter),
      get_recent_transactions(filter),
      get_recent_debt_clearances(filter),
    ]);

  const margin =
    stats.total_sales > 0
      ? Math.round((stats.net_profit / stats.total_sales) * 100)
      : null;
  const most_sold = best_sellers[0]?.total_qty || 1;

  return (
    <>
      <Topbar page="Dashboard">
        <FilterButtons />
      </Topbar>

      <PageBody>
        <StatStrip>
          <Stat
            label={`Sales${period.suffix}`}
            value={format_money(stats.total_sales)}
            note={comparison(
              stats.total_sales,
              stats.previous_sales,
              period.before,
            )}
          />
          <Stat
            label={`Profit${period.suffix}`}
            value={format_money(stats.net_profit)}
            note={margin === null ? "No sales to earn from" : `${margin}% of sales`}
          />
          <Stat
            label="Owed by customers"
            value={format_money(stats.pending_debts)}
            note={
              stats.unpaid_sales > 0
                ? `On ${plural(stats.unpaid_sales, "sale")}`
                : "Nobody owes anything"
            }
            href="/customers"
          />
          <Stat
            label="Low stock"
            value={format_count(stats.low_stock_count)}
            note={
              stats.low_stock_count > 0
                ? `Products with ${LOW_STOCK_THRESHOLD} or fewer left`
                : "Everything is well stocked"
            }
            href="/inventory?filter=low+stock"
          />
        </StatStrip>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader
              title={period.chart}
              action={<TrendLegend trend={trend} before={period.legend} />}
            />
            <SalesTrendChart
              trend={trend}
              summary={`${period.chart}. ${format_money(
                trend.points.reduce((sum, point) => sum + point.total, 0),
              )} in total.`}
            />
          </Card>

          <Card>
            <CardHeader title="Best sellers" />
            {best_sellers.length === 0 ? (
              <EmptyState title={`Nothing sold ${period.empty}`} />
            ) : (
              <ol className="flex flex-col gap-4 px-5 pt-1 pb-5">
                {best_sellers.map((item) => (
                  <li key={`${item.product_id}-${item.product_name}`}>
                    <div className="flex items-baseline justify-between gap-4">
                      <Link
                        href={`/inventory/${item.product_id}`}
                        className="min-w-0 truncate hover:underline"
                      >
                        {item.product_name}
                      </Link>
                      <span className="shrink-0 text-muted-foreground tabular-nums">
                        {format_count(item.total_qty)} sold
                      </span>
                    </div>
                    <div className="mt-2 h-1 rounded-full bg-muted" aria-hidden>
                      <div
                        className="h-full rounded-full bg-foreground/35"
                        style={{
                          width: `${(item.total_qty / most_sold) * 100}%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Recent sales"
              action={
                <Button variant="ghost" size="sm" className="-mr-2" asChild>
                  <Link href="/sales">All sales</Link>
                </Button>
              }
            />
            {transactions.length === 0 ? (
              <EmptyState
                title={`Nothing sold ${period.empty}`}
                action={
                  <Button variant="outline" asChild>
                    <Link href="/terminal">Open the terminal</Link>
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-border border-t border-border">
                {transactions.map((sale) => (
                  <li key={sale.id}>
                    <Link
                      href={`/sales?sale=${sale.id}`}
                      className="flex min-h-15 items-center gap-4 px-5 py-2 transition-colors duration-150 ease-soft hover:bg-muted/60 focus-visible:-outline-offset-2"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {sale.customer_name ?? "Walk-in"}
                        </span>
                        <span className="block truncate text-faint">
                          {format_day(sale.created_at)},{" "}
                          {format_time(sale.created_at)},{" "}
                          {payment_label(sale.payment_method)}
                        </span>
                      </span>
                      <StatusBadge status={sale.status} />
                      <span className="w-22 shrink-0 text-right font-medium tabular-nums">
                        {format_money(sale.total_amount)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Debts paid back"
              action={
                <Button variant="ghost" size="sm" className="-mr-2" asChild>
                  <Link href="/customers">All debts</Link>
                </Button>
              }
            />
            {repayments.length === 0 ? (
              <EmptyState
                title={
                  filter === "all"
                    ? "No debts paid back yet"
                    : `No debts paid back ${period.empty}`
                }
                body="Payments recorded on a customer's page show up here."
              />
            ) : (
              <ul className="divide-y divide-border border-t border-border">
                {repayments.map((repayment) => (
                  <li key={repayment.id}>
                    <Link
                      href={
                        repayment.customer_id
                          ? `/customers/${repayment.customer_id}/${repayment.sale_id}`
                          : `/sales?sale=${repayment.sale_id}`
                      }
                      className="flex min-h-15 items-center gap-4 px-5 py-2 transition-colors duration-150 ease-soft hover:bg-muted/60 focus-visible:-outline-offset-2"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {repayment.customer_name ?? "Deleted customer"}
                        </span>
                        <span className="block truncate text-faint">
                          {format_day(repayment.created_at)},{" "}
                          {format_time(repayment.created_at)},{" "}
                          {payment_label(repayment.payment_method)}
                        </span>
                      </span>
                      <span className="shrink-0 text-right font-medium tabular-nums">
                        {format_money(repayment.amount_paid)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </PageBody>
    </>
  );
}

/** Only shown when there are two things on the chart to tell apart. */
function TrendLegend({ trend, before }: { trend: SalesTrend; before: string }) {
  if (trend.points.every((point) => point.before === null)) return null;

  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      <li className="flex items-center gap-2">
        <span className="size-2.5 rounded-[3px] bg-chart-1" aria-hidden />
        This period
      </li>
      <li className="flex items-center gap-2">
        <span className="size-2.5 rounded-[3px] bg-chart-2" aria-hidden />
        {before}
      </li>
    </ul>
  );
}
