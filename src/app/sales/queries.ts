import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  range_from_day_strings,
  shop_day_key,
  type DateRange,
} from "@/lib/dates";
import { round_money } from "@/lib/sale-rules";
import { format_sale_row } from "@/utils/helpers";
import { PAGE_SIZE } from "./constants";
import type { StatusFilter } from "./filters";

/** Everything a receipt needs. */
export const sale_include = {
  customer: { select: { id: true, name: true } },
  seller: { select: { name: true } },
  sale_items: {
    select: {
      id: true,
      product_name: true,
      quantity: true,
      unit_price: true,
      total_price: true,
      product: { select: { name: true } },
    },
    // Items saved in the same moment share a time, so the id settles the order.
    orderBy: [{ created_at: "asc" }, { id: "asc" }],
  },
  _count: { select: { repayments: true } },
} satisfies Prisma.SaleInclude;

export type SaleRecord = Prisma.SaleGetPayload<{
  include: typeof sale_include;
}>;

export type SaleRow = {
  id: string;
  created_at: Date;
  total_amount: number;
  amount_paid: number;
  remaining: number;
  status: string;
  payment_method: string;
  /** Only means something while `remaining` is above zero. */
  repayment_date: Date;
  notes: string | null;
  customer_name: string | null;
  customer_id: string | null;
  seller_name: string | null;
  /** Payments recorded after the sale. A sale that has any can't be voided. */
  repayments_count: number;
  items: {
    id: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    name: string;
  }[];
};

export type DayTotals = Record<string, { count: number; total: number }>;

export type SalesPage = {
  sales: SaleRow[];
  /** Totals per "YYYY-MM-DD" for the days on this page. */
  day_totals: DayTotals;
  total: number;
  page: number;
};

export type SaleStats = {
  total_sales_count: number;
  total_revenue: number;
  avg_order_value: number;
  collected: number;
  still_owed: number;
  owing_count: number;
  last_sale_at: Date | null;
};

function sales_where(
  range: DateRange,
  status: StatusFilter = "all",
): Prisma.SaleWhereInput {
  return {
    created_at: { gte: range.start, lte: range.end },
    ...(status !== "all" && { status }),
  };
}

export async function get_sales(
  page: number,
  range: DateRange,
  status: StatusFilter,
): Promise<SalesPage> {
  const where = sales_where(range, status);

  const [records, total] = await Promise.all([
    prisma.sale.findMany({
      where,
      orderBy: { created_at: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: sale_include,
    }),
    prisma.sale.count({ where }),
  ]);

  // Past the last page, for example after voiding the only sale on it.
  const last_page = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (page > last_page) return get_sales(last_page, range, status);

  return {
    sales: records.map(format_sale_row),
    day_totals: await get_day_totals(records, status),
    total,
    page,
  };
}

/**
 * A day can start on one page and end on the next, so its total is added up
 * from all of its sales and not only the ones on this page.
 */
async function get_day_totals(
  records: SaleRecord[],
  status: StatusFilter,
): Promise<DayTotals> {
  if (records.length === 0) return {};

  const newest = shop_day_key(records[0].created_at);
  const oldest = shop_day_key(records[records.length - 1].created_at);
  const sales = await prisma.sale.findMany({
    where: sales_where(range_from_day_strings(oldest, newest), status),
    select: { created_at: true, total_amount: true },
  });

  const totals: DayTotals = {};
  for (const sale of sales) {
    const key = shop_day_key(sale.created_at);
    const day = totals[key] ?? { count: 0, total: 0 };
    totals[key] = {
      count: day.count + 1,
      total: round_money(day.total + sale.total_amount),
    };
  }
  return totals;
}

/** One sale by id, for links that open it whatever page it is on. */
export async function get_sale(sale_id: string): Promise<SaleRow | null> {
  const sale = await prisma.sale.findUnique({
    where: { id: sale_id },
    include: sale_include,
  });
  return sale && format_sale_row(sale);
}

export async function get_sale_stats(range: DateRange): Promise<SaleStats> {
  const where = sales_where(range);

  const [agg, owing_count] = await Promise.all([
    prisma.sale.aggregate({
      where,
      _count: { id: true },
      _sum: { total_amount: true, amount_paid: true, remaining: true },
      _avg: { total_amount: true },
      _max: { created_at: true },
    }),
    prisma.sale.count({ where: { ...where, remaining: { gt: 0 } } }),
  ]);

  return {
    total_sales_count: agg._count.id,
    total_revenue: agg._sum.total_amount ?? 0,
    avg_order_value: agg._avg.total_amount ?? 0,
    collected: agg._sum.amount_paid ?? 0,
    still_owed: agg._sum.remaining ?? 0,
    owing_count,
    last_sale_at: agg._max.created_at,
  };
}
