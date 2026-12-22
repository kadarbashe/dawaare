import Image from "next/image";
import { notFound } from "next/navigation";
import PageBody from "@/components/PageBody";
import Topbar from "@/components/Topbar";
import {
  Card,
  CardHeader,
  EmptyState,
  Stat,
  StatStrip,
} from "@/components/ui/card";
import { StockBadge } from "@/components/ui/status-badge";
import { is_admin } from "@/lib/auth-guard";
import { shop_day_key, shop_now } from "@/lib/dates";
import { prisma } from "@/lib/db";
import {
  format_count,
  format_date,
  format_money,
  plural,
} from "@/lib/format";
import DeleteProduct from "../_components/DeleteProduct";
import EditProduct from "../_components/EditProduct";
import { category_label, margin_text } from "../labels";
import RecentSales from "./_components/RecentSales";
import UnitsChart from "./_components/UnitsChart";

const SALES_PAGE_SIZE = 10;

type SoldItem = {
  quantity: number;
  total_price: number;
  cost_price: number | null;
};

/** Totals for some sales of the product. */
function add_up(items: SoldItem[], current_cost: number) {
  let units = 0;
  let revenue = 0;
  let profit = 0;
  for (const item of items) {
    // The cost at the time of the sale. Old sales didn't record it, so they
    // use today's cost.
    const cost = item.cost_price ?? current_cost;
    units += item.quantity;
    revenue += item.total_price;
    profit += item.total_price - cost * item.quantity;
  }
  return { units, revenue, profit };
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const { id } = await params;
  const { page: asked_page } = await searchParams;

  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) notFound();

  // Sales are dated by the sale itself, the same as on the sales page and
  // the dashboard.
  const [admin, categories, sold_items] = await Promise.all([
    is_admin(),
    prisma.itemsCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.saleItem.findMany({
      where: { product_id: id },
      select: {
        quantity: true,
        total_price: true,
        cost_price: true,
        sale: { select: { created_at: true } },
      },
    }),
  ]);

  const last_page = Math.max(1, Math.ceil(sold_items.length / SALES_PAGE_SIZE));
  const page = Math.min(
    last_page,
    Math.max(1, Number.parseInt(String(asked_page), 10) || 1),
  );
  const sales = await prisma.saleItem.findMany({
    where: { product_id: id },
    orderBy: [{ sale: { created_at: "desc" } }, { id: "asc" }],
    skip: (page - 1) * SALES_PAGE_SIZE,
    take: SALES_PAGE_SIZE,
    select: {
      id: true,
      quantity: true,
      unit_price: true,
      total_price: true,
      sale: {
        select: {
          id: true,
          created_at: true,
          status: true,
          customer: { select: { name: true } },
        },
      },
    },
  });

  // Today and the 29 days before it, against the 30 days before those.
  const today = shop_now();
  const period_start = today.subtract(29, "day").startOf("day").toDate();
  const previous_start = today.subtract(59, "day").startOf("day").toDate();
  const recent_items = sold_items.filter(
    (item) => item.sale.created_at >= period_start,
  );
  const previous_items = sold_items.filter(
    (item) =>
      item.sale.created_at >= previous_start &&
      item.sale.created_at < period_start,
  );

  const recent = add_up(recent_items, product.cost_price);
  const previous = add_up(previous_items, product.cost_price);
  const all_time = add_up(sold_items, product.cost_price);

  const units_by_day = new Map<string, number>();
  for (const item of recent_items) {
    const key = shop_day_key(item.sale.created_at);
    units_by_day.set(key, (units_by_day.get(key) ?? 0) + item.quantity);
  }
  const days = Array.from({ length: 30 }, (_, index) => {
    const day = today.subtract(29 - index, "day");
    return {
      date: format_date(day.toDate()),
      units: units_by_day.get(day.format("YYYY-MM-DD")) ?? 0,
    };
  });

  const facts = [
    { label: "Price", value: format_money(product.price) },
    { label: "Cost", value: format_money(product.cost_price) },
    {
      label: "Margin",
      value: margin_text(product.price, product.cost_price),
    },
    {
      label: "SKU",
      value: <span className="font-mono break-all">{product.sku}</span>,
    },
    { label: "Category", value: category_label(product.category) },
    { label: "Added", value: format_date(product.created_at) },
  ];

  return (
    <>
      <Topbar
        page={product.name}
        back={{ href: "/inventory", label: "Back to inventory" }}
      >
        <EditProduct
          product={product}
          categories={categories}
          is_admin={admin}
        />
      </Topbar>

      <PageBody>
        <div className="grid items-start gap-6 xl:grid-cols-3">
          <Card className="overflow-hidden">
            <div className="relative bg-muted max-xl:h-64 xl:aspect-square">
              {product.image ? (
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  sizes="(min-width: 80rem) 24rem, 100vw"
                  className="object-contain"
                />
              ) : (
                <p className="absolute inset-0 grid place-items-center text-faint">
                  No photo
                </p>
              )}
            </div>

            <dl className="divide-y divide-border border-t border-border">
              <div className="flex min-h-11 items-center justify-between gap-4 px-5 py-2">
                <dt className="text-faint">Stock</dt>
                <dd>
                  <StockBadge qty={product.stock_qty} />
                </dd>
              </div>
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className="flex min-h-11 items-center justify-between gap-4 px-5 py-2"
                >
                  <dt className="text-faint">{fact.label}</dt>
                  <dd className="min-w-0 text-right">{fact.value}</dd>
                </div>
              ))}
            </dl>

            {admin && (
              <div className="border-t border-border px-5 py-4">
                <DeleteProduct
                  product_id={product.id}
                  product_name={product.name}
                  sales_count={sold_items.length}
                  leave_page
                />
              </div>
            )}
          </Card>

          <div className="flex min-w-0 flex-col gap-6 xl:col-span-2">
            <StatStrip>
              <Stat
                label="Units sold, last 30 days"
                value={format_count(recent.units)}
                note={`${format_count(previous.units)} in the 30 days before`}
              />
              <Stat
                label="Revenue, last 30 days"
                value={format_money(recent.revenue)}
                note={`${format_money(previous.revenue)} in the 30 days before`}
              />
              <Stat
                label="Profit, last 30 days"
                value={format_money(recent.profit)}
                note={`${format_money(previous.profit)} in the 30 days before`}
              />
            </StatStrip>

            <Card>
              <CardHeader
                title="Units sold by day"
                note="The last 30 days"
              />
              {recent.units > 0 ? (
                <UnitsChart
                  days={days}
                  summary={`Units sold by day over the last 30 days, ${plural(recent.units, "unit")} in total`}
                />
              ) : (
                <EmptyState
                  title="Nothing sold in the last 30 days"
                  body={
                    product.stock_qty > 0
                      ? "Days with sales show up here as bars."
                      : "There is none in stock to sell. Add stock with Edit product."
                  }
                />
              )}
            </Card>

            <Card className="@container">
              <CardHeader
                title="Recent sales"
                note={
                  sold_items.length > 0 &&
                  `${plural(all_time.units, "unit")} sold in all: ${format_money(all_time.revenue)} revenue, ${format_money(all_time.profit)} profit`
                }
              />
              {sold_items.length > 0 ? (
                <RecentSales
                  product_id={product.id}
                  sales={sales}
                  page={page}
                  page_size={SALES_PAGE_SIZE}
                  total={sold_items.length}
                />
              ) : (
                <EmptyState
                  title="Never sold"
                  body="Each sale of this product is listed here, with who bought it."
                />
              )}
            </Card>
          </div>
        </div>
      </PageBody>
    </>
  );
}
