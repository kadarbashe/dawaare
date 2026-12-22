// Server-side data fetching helpers (not Server Actions)

import { prisma } from "@/lib/db";
import {
  resolve_range,
  shop_day_key,
  shop_now,
  to_shop_time,
} from "@/lib/dates";
import { LOW_STOCK_THRESHOLD } from "@/lib/sale-rules";

export type DashboardStats = {
  total_sales: number;
  /** null when the selected period has no prior period to compare against. */
  previous_sales: number | null;
  net_profit: number;
  pending_debts: number;
  /** How many sales still have something left to pay. */
  unpaid_sales: number;
  low_stock_count: number;
};

export type TrendPoint = {
  /** Short text for the axis: "Tue", "12 Dec" or "Dec". */
  label: string;
  /** Full text for the tooltip: "Tue 22 Dec 2026" or "December 2026". */
  title: string;
  total: number;
  /** The same day in the period before, when there is one to compare with. */
  before: number | null;
  before_title: string | null;
};

export type SalesTrend = {
  points: TrendPoint[];
  /** "today" means only the last point belongs to the selected period. */
  highlight: "all" | "today";
  unit: "day" | "month";
};

export type BestSeller = {
  product_id: string;
  product_name: string;
  total_qty: number;
};

export type RecentTransaction = {
  id: string;
  created_at: Date;
  customer_name: string | null;
  total_amount: number;
  remaining: number;
  payment_method: string;
  status: string;
};

export type DebtClearance = {
  id: string;
  sale_id: string;
  customer_id: string | null;
  customer_name: string | null;
  created_at: Date;
  amount_paid: number;
  payment_method: string;
};

export async function get_dashboard_stats(
  filter: string = "daily",
): Promise<DashboardStats> {
  const { current, previous } = resolve_range(filter);

  const [current_agg, prev_agg, debts_agg, low_stock_count, sold_items] =
    await Promise.all([
      prisma.sale.aggregate({
        where: {
          created_at: { gte: current.start, lte: current.end },
        },
        _sum: { total_amount: true },
      }),
      previous
        ? prisma.sale.aggregate({
            where: {
              created_at: { gte: previous.start, lte: previous.end },
            },
            _sum: { total_amount: true },
          })
        : null,
      prisma.sale.aggregate({
        where: {
          remaining: { gt: 0 },
        },
        _sum: { remaining: true },
        _count: true,
      }),
      prisma.product.count({
        where: { stock_qty: { lte: LOW_STOCK_THRESHOLD } },
      }),
      prisma.saleItem.findMany({
        where: {
          sale: {
            created_at: { gte: current.start, lte: current.end },
          },
        },
        select: {
          quantity: true,
          unit_price: true,
          cost_price: true,
          product: { select: { cost_price: true } },
        },
      }),
    ]);

  // Profit uses the cost captured at sale time; older rows predate that column
  // and fall back to the product's current cost.
  const net_profit = sold_items.reduce((acc, item) => {
    const cost = item.cost_price ?? item.product?.cost_price ?? 0;
    return acc + (item.unit_price - cost) * item.quantity;
  }, 0);

  return {
    total_sales: current_agg._sum.total_amount ?? 0,
    previous_sales: prev_agg ? (prev_agg._sum.total_amount ?? 0) : null,
    net_profit,
    pending_debts: debts_agg._sum.remaining ?? 0,
    unpaid_sales: debts_agg._count,
    low_stock_count,
  };
}

/**
 * The chart behind the page's period. One day on its own is a single bar, so
 * "Today" shows the week leading up to it. "All time" goes by month and stops
 * at a year.
 */
export async function get_sales_trend(
  filter: string = "daily",
): Promise<SalesTrend> {
  if (filter === "all") return get_monthly_trend();

  const today = shop_now();
  const days = filter === "monthly" ? 30 : 7;
  // Only a week lines up with the one before it, Monday against Monday.
  const compare = filter === "weekly";
  const from = today
    .subtract(compare ? days * 2 - 1 : days - 1, "day")
    .startOf("day");

  const sales = await prisma.sale.findMany({
    where: {
      created_at: { gte: from.toDate(), lte: today.endOf("day").toDate() },
    },
    select: { created_at: true, total_amount: true },
  });

  const totals = new Map<string, number>();
  for (const sale of sales) {
    const key = shop_day_key(sale.created_at);
    totals.set(key, (totals.get(key) ?? 0) + sale.total_amount);
  }

  const points: TrendPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = today.subtract(i, "day");
    const day_before = day.subtract(days, "day");

    points.push({
      label: day.format(days > 7 ? "D MMM" : "ddd"),
      title: day.format("ddd D MMM YYYY"),
      total: totals.get(day.format("YYYY-MM-DD")) ?? 0,
      before: compare
        ? (totals.get(day_before.format("YYYY-MM-DD")) ?? 0)
        : null,
      before_title: compare ? day_before.format("ddd D MMM YYYY") : null,
    });
  }

  return { points, highlight: filter === "daily" ? "today" : "all", unit: "day" };
}

async function get_monthly_trend(): Promise<SalesTrend> {
  const this_month = shop_now().startOf("month");
  const year_ago = this_month.subtract(11, "month");

  const sales = await prisma.sale.findMany({
    where: { created_at: { gte: year_ago.toDate() } },
    select: { created_at: true, total_amount: true },
    orderBy: { created_at: "asc" },
  });

  const totals = new Map<string, number>();
  for (const sale of sales) {
    const key = to_shop_time(sale.created_at).format("YYYY-MM");
    totals.set(key, (totals.get(key) ?? 0) + sale.total_amount);
  }

  // Starts at the first month with a sale, so a new shop doesn't open on a
  // row of empty months.
  const first = sales[0]
    ? to_shop_time(sales[0].created_at).startOf("month")
    : this_month;
  const months = this_month.diff(first, "month") + 1;

  const points: TrendPoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const month = this_month.subtract(i, "month");
    points.push({
      label: month.format("MMM"),
      title: month.format("MMMM YYYY"),
      total: totals.get(month.format("YYYY-MM")) ?? 0,
      before: null,
      before_title: null,
    });
  }

  return { points, highlight: "all", unit: "month" };
}

export async function get_best_sellers(
  filter: string = "daily",
): Promise<BestSeller[]> {
  const { current } = resolve_range(filter);

  const sale_items = await prisma.saleItem.groupBy({
    by: ["product_id", "product_name"],
    where: {
      sale: {
        created_at: { gte: current.start, lte: current.end },
      },
    },
    _sum: {
      quantity: true,
    },
    orderBy: {
      _sum: {
        quantity: "desc",
      },
    },
    take: 6,
  });

  return sale_items.map((item) => ({
    product_id: item.product_id,
    product_name: item.product_name,
    total_qty: item._sum.quantity ?? 0,
  }));
}

export async function get_recent_transactions(
  filter: string = "daily",
): Promise<RecentTransaction[]> {
  const { current } = resolve_range(filter);

  const sales = await prisma.sale.findMany({
    where: {
      created_at: { gte: current.start, lte: current.end },
    },
    orderBy: { created_at: "desc" },
    take: 6,
    select: {
      id: true,
      created_at: true,
      total_amount: true,
      remaining: true,
      payment_method: true,
      status: true,
      customer: { select: { name: true } },
    },
  });

  return sales.map(({ customer, ...sale }) => ({
    ...sale,
    customer_name: customer?.name ?? null,
  }));
}

export async function get_recent_debt_clearances(
  filter: string = "daily",
): Promise<DebtClearance[]> {
  const { current } = resolve_range(filter);

  const repayments = await prisma.repayment.findMany({
    where: {
      created_at: { gte: current.start, lte: current.end },
    },
    orderBy: { created_at: "desc" },
    take: 6,
    select: {
      id: true,
      sale_id: true,
      repaid_amount: true,
      payment_method: true,
      created_at: true,
      sale: {
        select: { customer: { select: { id: true, name: true } } },
      },
    },
  });

  return repayments.map((repayment) => ({
    id: repayment.id,
    sale_id: repayment.sale_id,
    customer_id: repayment.sale.customer?.id ?? null,
    customer_name: repayment.sale.customer?.name ?? null,
    created_at: repayment.created_at,
    amount_paid: repayment.repaid_amount,
    payment_method: repayment.payment_method,
  }));
}
