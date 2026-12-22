"use client";

import { useState, useTransition } from "react";
import toast from "react-hot-toast";
import AlertWindow from "@/components/AlertWindow";
import DialogModal from "@/components/DialogModel";
import { Button } from "@/components/ui/button";
import RepayDebtModal from "@/app/customers/_components/RepayDebtModal";
import { format_money, plural, receipt_number } from "@/lib/format";
import { delete_sale } from "../server";
import type { SaleRow } from "../queries";
import SaleReceipt from "./SaleReceipt";

/** What delete_sale does, in the words of the shop. */
function void_consequence(sale: SaleRow) {
  const units = sale.items.reduce((sum, item) => sum + item.quantity, 0);
  const owed =
    sale.remaining > 0 ? ` and the ${format_money(sale.remaining)} still owed` : "";
  return `${plural(units, "item")} will go back into stock, and the sale is deleted with the ${format_money(sale.amount_paid)} paid on it${owed}. This can't be undone.`;
}

interface SaleDetailsProps {
  /** The sale to show. Null keeps the dialog closed. */
  sale: SaleRow | null;
  /** Only admins can void. The server checks this again. */
  can_void: boolean;
  onClose: () => void;
}

export default function SaleDetails({
  sale,
  can_void,
  onClose,
}: SaleDetailsProps) {
  const [is_confirming, setIsConfirming] = useState(false);
  const [is_paying, setIsPaying] = useState(false);
  const [voiding, startVoiding] = useTransition();

  // The back button can close the sale while one of these is open over it.
  if (!sale && (is_confirming || is_paying)) {
    setIsConfirming(false);
    setIsPaying(false);
  }

  const owes = sale !== null && sale.remaining > 0;
  const has_repayments = sale !== null && sale.repayments_count > 0;

  const void_sale = () => {
    if (!sale) return;
    startVoiding(async () => {
      try {
        const result = await delete_sale(sale.id);
        setIsConfirming(false);
        if (result.success) {
          toast.success("Sale voided");
          onClose();
        } else {
          toast.error(result.error ?? "The sale couldn't be voided.");
        }
      } catch {
        setIsConfirming(false);
        toast.error(
          "No answer from the server. Check the connection and try again.",
        );
      }
    });
  };

  return (
    <>
      <DialogModal
        isOpen={sale !== null}
        onClose={onClose}
        title="Sale details"
        max_width="max-w-md"
        // The page's grey behind the paper, so its torn edges show.
        className="border-t border-border bg-background pt-5"
        footer={
          owes || can_void ? (
            <>
              {can_void && has_repayments && (
                <p className="basis-full text-xs text-pretty text-faint">
                  Payments were recorded after this sale, so it can&apos;t be
                  voided.
                </p>
              )}
              {can_void && (
                <Button
                  variant="destructive"
                  className="mr-auto"
                  disabled={has_repayments}
                  onClick={() => setIsConfirming(true)}
                >
                  Void sale
                </Button>
              )}
              {owes && (
                <Button onClick={() => setIsPaying(true)}>
                  Record payment
                </Button>
              )}
            </>
          ) : undefined
        }
      >
        {sale && <SaleReceipt sale={sale} />}
      </DialogModal>

      <RepayDebtModal
        isOpen={is_paying && sale !== null}
        onClose={() => setIsPaying(false)}
        sale={sale}
      />

      <AlertWindow
        isOpen={is_confirming && sale !== null}
        onClose={() => setIsConfirming(false)}
        onConfirm={void_sale}
        title={sale ? `Void sale ${receipt_number(sale.id)}?` : ""}
        description={sale ? void_consequence(sale) : ""}
        confirmText="Void sale"
        pending={voiding}
      />
    </>
  );
}
