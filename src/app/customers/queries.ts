import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { round_money } from "@/lib/sale-rules";
import { format_sale_row } from "@/utils/helpers";
import { sale_include, type SaleRow } from "../sales/queries";

export type CustomerListItem = {
  id: string;
  name: string;
  phone: string;
  /** What they still owe across all their sales. */
  balance: number;
  last_sale_at: Date | null;
};

/** Every customer by name, with their balance and last purchase. */
export async function get_customer_list(): Promise<CustomerListItem[]> {
  const [customers, sales] = await Promise.all([
    prisma.customer.findMany({
      select: { id: true, name: true, phone: true },
      orderBy: { name: "asc" },
    }),
    // One row per customer, so everyone gets their own last purchase.
    prisma.sale.groupBy({
      by: ["customer_id"],
      where: { customer_id: { not: null } },
      _sum: { remaining: true },
      _max: { created_at: true },
    }),
  ]);
  const by_customer = new Map(sales.map((row) => [row.customer_id, row]));

  return customers.map((customer) => {
    const row = by_customer.get(customer.id);
    return {
      ...customer,
      balance: round_money(row?._sum.remaining ?? 0),
      last_sale_at: row?._max.created_at ?? null,
    };
  });
}

const sale_line_select = {
  id: true,
  created_at: true,
  total_amount: true,
  amount_paid: true,
  remaining: true,
  status: true,
  repayment_date: true,
  sale_items: {
    select: { product_name: true },
    orderBy: [{ created_at: "asc" }, { id: "asc" }],
  },
} satisfies Prisma.SaleSelect;

/** Every unpaid sale, the one due first at the top. */
export async function get_open_debts() {
  return prisma.sale.findMany({
    where: { remaining: { gt: 0 } },
    orderBy: { repayment_date: "asc" },
    select: {
      ...sale_line_select,
      customer: { select: { id: true, name: true } },
    },
  });
}

/** One customer with all their sales, newest first. Null for unknown ids. */
export async function get_customer(customer_id: string) {
  return prisma.customer.findUnique({
    where: { id: customer_id },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      address: true,
      notes: true,
      sales: {
        orderBy: { created_at: "desc" },
        select: sale_line_select,
      },
    },
  });
}

export type Payment = {
  id: string;
  paid_at: Date;
  amount: number;
  method: string;
  at_sale: boolean;
  /** Left to pay after this payment. Null when the figures don't add up. */
  left: number | null;
};

/** One sale with every payment made on it, oldest first. */
export async function get_sale_with_payments(
  sale_id: string,
): Promise<{ sale: SaleRow; payments: Payment[] } | null> {
  const record = await prisma.sale.findUnique({
    where: { id: sale_id },
    include: { ...sale_include, repayments: { orderBy: { created_at: "asc" } } },
  });
  if (!record) return null;

  const { repayments, ...sale } = record;

  // Only later payments are stored one by one. What was paid at the counter is
  // the rest of the amount paid.
  const repaid = repayments.reduce((sum, r) => sum + r.repaid_amount, 0);
  const paid_at_sale = round_money(sale.amount_paid - repaid);
  const adds_up =
    paid_at_sale >= 0 &&
    round_money(sale.total_amount - sale.amount_paid - sale.remaining) === 0;

  const entries: Omit<Payment, "left">[] = repayments.map((repayment) => ({
    id: repayment.id,
    paid_at: repayment.created_at,
    amount: repayment.repaid_amount,
    method: repayment.payment_method,
    at_sale: false,
  }));
  if (paid_at_sale > 0) {
    entries.unshift({
      id: "at-sale",
      paid_at: sale.created_at,
      amount: paid_at_sale,
      method: sale.payment_method,
      at_sale: true,
    });
  }

  let left = sale.total_amount;
  const payments = entries.map((entry) => {
    left = round_money(left - entry.amount);
    return { ...entry, left: adds_up ? left : null };
  });

  return { sale: format_sale_row(sale), payments };
}
