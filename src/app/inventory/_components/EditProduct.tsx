"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ItemsCategory, Product } from "@/utils/types";
import ProductDialog from "./ProductDialog";

export default function EditProduct({
  product,
  categories,
  is_admin,
  icon_only,
}: {
  product: Product;
  categories: ItemsCategory[];
  is_admin: boolean;
  /** For table rows, where every row has one. */
  icon_only?: boolean;
}) {
  const [is_open, setIsOpen] = useState(false);

  return (
    <>
      {icon_only ? (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Edit ${product.name}`}
          title="Edit"
          onClick={() => setIsOpen(true)}
        >
          <Pencil aria-hidden />
        </Button>
      ) : (
        <Button aria-label="Edit product" onClick={() => setIsOpen(true)}>
          <Pencil aria-hidden />
          <span>
            Edit<span className="max-sm:hidden"> product</span>
          </span>
        </Button>
      )}

      <ProductDialog
        isOpen={is_open}
        onClose={() => setIsOpen(false)}
        categories={categories}
        is_admin={is_admin}
        product={product}
      />
    </>
  );
}
