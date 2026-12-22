import type { Prisma } from "@prisma/client";
import ButtonAddProduct from "@/components/buttonAddProduct";
import PageBody from "@/components/PageBody";
import Topbar from "@/components/Topbar";
import { Stat, StatStrip } from "@/components/ui/card";
import { is_admin } from "@/lib/auth-guard";
import { shop_now } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { format_count, format_money } from "@/lib/format";
import { is_low_stock_qty, LOW_STOCK_THRESHOLD } from "@/lib/sale-rules";
import InventoryClient from "./_components/InventoryClient";
import { PAGE_SIZE, read_filters } from "./filters";

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const asked = read_filters(await searchParams);

  // The headline numbers cover every product, whatever the list is showing.
  const [all_products, categories, admin] = await Promise.all([
    prisma.product.findMany({
      select: { price: true, stock_qty: true, created_at: true },
    }),
    prisma.itemsCategory.findMany({ orderBy: { name: "asc" } }),
    is_admin(),
  ]);

  const month_ago = shop_now().subtract(1, "month").toDate();
  const new_products = all_products.filter(
    (product) => product.created_at >= month_ago,
  );
  const stock_value = (products: typeof all_products) =>
    products.reduce(
      (sum, product) => sum + product.price * product.stock_qty,
      0,
    );
  const new_value = stock_value(new_products);
  const low_count = all_products.filter((product) =>
    is_low_stock_qty(product.stock_qty),
  ).length;
  const out_count = all_products.filter(
    (product) => product.stock_qty === 0,
  ).length;

  // A category that was renamed or deleted since the link was made.
  const category = categories.some((row) => row.name === asked.category)
    ? asked.category
    : "";

  const conditions: Prisma.ProductWhereInput[] = [];
  const term = asked.q.trim();
  if (term !== "") {
    conditions.push({
      OR: [
        { name: { contains: term, mode: "insensitive" } },
        { sku: { contains: term, mode: "insensitive" } },
      ],
    });
  }
  if (asked.stock === "out of stock") conditions.push({ stock_qty: 0 });
  if (asked.stock === "low stock") {
    conditions.push({ stock_qty: { lte: LOW_STOCK_THRESHOLD } });
  }
  if (category !== "") conditions.push({ category });
  const where: Prisma.ProductWhereInput = { AND: conditions };

  const order_by: Prisma.ProductOrderByWithRelationInput =
    asked.sort === "lowest price"
      ? { price: "asc" }
      : asked.sort === "highest price"
        ? { price: "desc" }
        : asked.sort === "oldest"
          ? { created_at: "asc" }
          : { created_at: "desc" };

  // The sale count decides whether a row can be deleted. The id settles
  // ties, so no product shows on two pages.
  const fetch_page = (page: number) =>
    prisma.product.findMany({
      where,
      orderBy: [order_by, { id: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { sale_items: true } } },
    });

  const [first_fetch, total] = await Promise.all([
    fetch_page(asked.page),
    prisma.product.count({ where }),
  ]);

  // Deleting the only product on the last page would otherwise leave an
  // empty page that reads as if nothing matched.
  const page = Math.min(asked.page, Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const products =
    page === asked.page ? first_fetch : await fetch_page(page);

  return (
    <>
      <Topbar page="Inventory">
        <ButtonAddProduct categories={categories} is_admin={admin} />
      </Topbar>

      <PageBody>
        <StatStrip>
          <Stat
            label="Products"
            value={format_count(all_products.length)}
            note={
              new_products.length > 0
                ? `${format_count(new_products.length)} added in the last month`
                : "None added in the last month"
            }
          />
          <Stat
            label="Stock value at selling price"
            value={
              // Six-figure amounts would be cut off at full size on a phone.
              <span className="max-sm:text-lg">
                {format_money(stock_value(all_products))}
              </span>
            }
            note={
              new_value > 0
                ? `${format_money(new_value)} added in the last month`
                : "Nothing added in the last month"
            }
          />
          <Stat
            label="Low stock"
            value={format_count(low_count)}
            note={`${LOW_STOCK_THRESHOLD} or fewer left, sold out included`}
            href="/inventory?filter=low+stock"
          />
          <Stat
            label="Out of stock"
            value={format_count(out_count)}
            note={out_count > 0 ? "None left to sell" : "Nothing has run out"}
            href="/inventory?filter=out+of+stock"
          />
        </StatStrip>

        <InventoryClient
          products={products}
          product_count={all_products.length}
          total={total}
          filters={{ ...asked, category, page }}
          categories={categories}
          is_admin={admin}
        />
      </PageBody>
    </>
  );
}
