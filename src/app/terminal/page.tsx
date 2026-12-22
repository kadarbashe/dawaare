import { prisma } from "@/lib/db";
import Topbar from "@/components/Topbar";
import { round_money } from "@/lib/sale-rules";
import type { CustomerHit } from "@/app/api/customers/route";
import TerminalWorkspace from "./_components/TerminalWorkspace";

export default async function TerminalPage({
  searchParams,
}: {
  searchParams: Promise<{ customer_id?: string | string[] }>;
}) {
  const { customer_id } = await searchParams;

  const [products, customer, exchange_rate] = await Promise.all([
    prisma.product.findMany({
      select: {
        id: true,
        name: true,
        sku: true,
        cost_price: true,
        price: true,
        stock_qty: true,
        image: true,
      },
      orderBy: { name: "asc" },
    }),
    typeof customer_id === "string" && customer_id !== ""
      ? find_customer(customer_id)
      : null,
    prisma.exchangeRate.findUnique({ where: { currency: "SLSH" } }),
  ]);

  return (
    <>
      <Topbar page="Terminal" />
      <TerminalWorkspace
        products={products}
        customer={customer}
        exchange_rate={exchange_rate?.rate}
      />
    </>
  );
}

// The same shape the customer search returns, so a customer who came in by
// link shows the same balance as one picked at the till.
async function find_customer(id: string): Promise<CustomerHit | null> {
  const customer = await prisma.customer.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      phone: true,
      sales: {
        where: { remaining: { gt: 0 } },
        select: { remaining: true },
      },
    },
  });
  if (!customer) return null;

  const { sales, ...rest } = customer;
  return {
    ...rest,
    balance: round_money(sales.reduce((sum, sale) => sum + sale.remaining, 0)),
  };
}
