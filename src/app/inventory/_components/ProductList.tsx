import Link from "next/link";
import { ProductThumb } from "@/components/ui/avatar";
import { StockBadge } from "@/components/ui/status-badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { format_money } from "@/lib/format";
import type { ItemsCategory, ProductWithSalesCount } from "@/utils/types";
import { category_label } from "../labels";
import DeleteProduct from "./DeleteProduct";
import EditProduct from "./EditProduct";

/**
 * One page of products. The columns follow the width of the card around it
 * (its @container), because the menu takes a share of the screen.
 */
export default function ProductList({
  products,
  categories,
  is_admin,
}: {
  products: ProductWithSalesCount[];
  categories: ItemsCategory[];
  is_admin: boolean;
}) {
  return (
    <Table>
      <THead>
        <tr>
          <TH>Product</TH>
          <TH className="@max-4xl:hidden">Category</TH>
          <TH className="@max-xl:hidden">Stock</TH>
          <TH numeric className="@max-2xl:hidden">
            Cost
          </TH>
          <TH numeric className="@max-xl:pr-5">
            Price
          </TH>
          <TH className="@max-xl:hidden">
            <span className="sr-only">Actions</span>
          </TH>
        </tr>
      </THead>
      <TBody>
        {products.map((product) => (
          <TR
            key={product.id}
            className="transition-colors duration-150 ease-soft hover:bg-muted/60"
          >
            {/* Takes the width the other columns leave, and cuts long names. */}
            <TD className="w-full max-w-0">
              <Link
                href={`/inventory/${product.id}`}
                className="group flex items-center gap-3 rounded-lg"
              >
                <ProductThumb name={product.name} image={product.image} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium underline-offset-4 group-hover:underline">
                    {product.name}
                  </span>
                  <span className="block truncate font-mono text-xs text-faint">
                    {product.sku}
                  </span>
                  {/* Phones have no room for a stock column. */}
                  <StockBadge
                    qty={product.stock_qty}
                    className="mt-1.5 @xl:hidden"
                  />
                </span>
              </Link>
            </TD>
            <TD className="whitespace-nowrap text-muted-foreground @max-4xl:hidden">
              {category_label(product.category)}
            </TD>
            <TD className="@max-xl:hidden">
              <StockBadge qty={product.stock_qty} />
            </TD>
            <TD numeric className="text-muted-foreground @max-2xl:hidden">
              {format_money(product.cost_price)}
            </TD>
            <TD numeric className="@max-xl:pr-5">
              {format_money(product.price)}
            </TD>
            <TD className="@max-xl:hidden">
              <div className="flex justify-end gap-1">
                <EditProduct
                  product={product}
                  categories={categories}
                  is_admin={is_admin}
                  icon_only
                />
                {is_admin && (
                  <DeleteProduct
                    product_id={product.id}
                    product_name={product.name}
                    sales_count={product._count.sale_items}
                    icon_only
                  />
                )}
              </div>
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
