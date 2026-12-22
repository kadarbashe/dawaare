"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import ProductDialog from "@/app/inventory/_components/ProductDialog";
import type { ItemsCategory } from "@/utils/types";
import { Button } from "./ui/button";

export default function ButtonAddProduct({
  categories,
  is_admin,
}: {
  categories: ItemsCategory[];
  is_admin: boolean;
}) {
  const [is_open, setIsOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>
        <Plus aria-hidden />
        Add product
      </Button>
      <ProductDialog
        isOpen={is_open}
        onClose={() => setIsOpen(false)}
        categories={categories}
        is_admin={is_admin}
      />
    </>
  );
}
