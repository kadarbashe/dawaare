"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import AlertWindow from "@/components/AlertWindow";
import DialogModal from "@/components/DialogModel";
import { Button } from "@/components/ui/button";
import { plural } from "@/lib/format";
import { deleteProduct } from "../server";
import { NO_ANSWER, try_action } from "../try-action";

/**
 * Deletes a product that was never sold. One with sales can't go without
 * taking its line off those receipts, so its button explains that instead.
 */
export default function DeleteProduct({
  product_id,
  product_name,
  sales_count,
  icon_only,
  leave_page,
}: {
  product_id: string;
  product_name: string;
  sales_count: number;
  /** For table rows, where every row has one. */
  icon_only?: boolean;
  /** Go back to the list afterwards, for the product's own page. */
  leave_page?: boolean;
}) {
  const router = useRouter();
  const [is_open, setIsOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const has_sales = sales_count > 0;

  const confirm = () => {
    if (pending) return;
    startTransition(async () => {
      const result = await try_action(deleteProduct(product_id));
      if (result?.status !== "success") {
        toast.error(result?.message ?? NO_ANSWER);
        return;
      }
      toast.success(result.message);
      setIsOpen(false);
      if (leave_page) router.replace("/inventory");
    });
  };

  return (
    <>
      {icon_only ? (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Delete ${product_name}`}
          title="Delete"
          onClick={() => setIsOpen(true)}
        >
          <Trash2 aria-hidden />
        </Button>
      ) : (
        <Button variant="destructive" onClick={() => setIsOpen(true)}>
          Delete product
        </Button>
      )}

      <AlertWindow
        isOpen={is_open && !has_sales}
        onClose={() => setIsOpen(false)}
        onConfirm={confirm}
        title={`Delete ${product_name}?`}
        description="It has never been sold, so no receipt changes. This can't be undone."
        confirmText="Delete product"
        pending={pending}
      />

      <DialogModal
        isOpen={is_open && has_sales}
        onClose={() => setIsOpen(false)}
        title={`${product_name} can't be deleted`}
        max_width="max-w-md"
        footer={
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Close
          </Button>
        }
      >
        <p className="text-pretty text-muted-foreground">
          It is part of {plural(sales_count, "sale")}, and those receipts still
          need it. To stop selling it, set its stock to 0.
        </p>
      </DialogModal>
    </>
  );
}
