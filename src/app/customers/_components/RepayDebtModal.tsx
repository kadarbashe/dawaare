"use client";

import { useId, useState, useTransition } from "react";
import toast from "react-hot-toast";
import DialogModal from "@/components/DialogModel";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { format_money, payment_label } from "@/lib/format";
import {
  PAYMENT_METHODS,
  round_money,
  type PaymentMethodValue,
} from "@/lib/sale-rules";
import { repayDebt } from "../server";

type OwedSale = {
  id: string;
  remaining: number;
  customer_name: string | null;
};

interface RepayDebtModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale: OwedSale | null;
}

/** Records money received on a sale that isn't fully paid. */
export default function RepayDebtModal({
  isOpen,
  onClose,
  sale,
}: RepayDebtModalProps) {
  const form_id = useId();
  const [saving, setSaving] = useState(false);

  return (
    <DialogModal
      isOpen={isOpen}
      onClose={onClose}
      title="Record payment"
      description={
        sale
          ? `${sale.customer_name ?? "This customer"} owes ${format_money(sale.remaining)} on this sale.`
          : undefined
      }
      max_width="max-w-md"
      persistent
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={form_id} pending={saving}>
            Record payment
          </Button>
        </>
      }
    >
      {sale && (
        <PaymentForm
          id={form_id}
          sale={sale}
          onSaving={setSaving}
          onSaved={() => {
            toast.success("Payment recorded");
            onClose();
          }}
        />
      )}
    </DialogModal>
  );
}

// Separate from the dialog so it starts empty each time it opens.
function PaymentForm({
  id,
  sale,
  onSaving,
  onSaved,
}: {
  id: string;
  sale: OwedSale;
  onSaving: (saving: boolean) => void;
  onSaved: () => void;
}) {
  const [amount_text, setAmountText] = useState("");
  const [method, setMethod] = useState<PaymentMethodValue>("ZAAD");
  const [amount_error, setAmountError] = useState<string>();
  const [form_error, setFormError] = useState<string>();
  const [, startTransition] = useTransition();

  const owed = round_money(sale.remaining);
  // An empty or half-typed amount counts as nothing.
  const amount = round_money(Number(amount_text) || 0);
  const is_over = amount > owed;
  const error = is_over
    ? `That is more than the ${format_money(owed)} left to pay.`
    : amount_error;

  const fill_in = (value: number) => {
    setAmountText(round_money(value).toFixed(2));
    setAmountError(undefined);
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (is_over) return;
    if (amount <= 0) {
      setAmountError("Enter how much was paid.");
      return;
    }
    const form_data = new FormData(event.currentTarget);

    onSaving(true);
    setFormError(undefined);
    startTransition(async () => {
      try {
        const result = await repayDebt(null, form_data);
        onSaving(false);
        if (result.success) onSaved();
        else setFormError(result.error);
      } catch {
        onSaving(false);
        setFormError(
          "No answer from the server. Check the customer's balance before you try again.",
        );
      }
    });
  };

  return (
    // The checks here have clearer words than the browser's own.
    <form
      id={id}
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-5 pt-1"
    >
      <FormError>{form_error}</FormError>
      <input type="hidden" name="saleId" value={sale.id} />
      <input type="hidden" name="paymentMethod" value={method} />

      <Field label="Amount received" htmlFor={`${id}-amount`} error={error}>
        <Input
          id={`${id}-amount`}
          name="paymentAmount"
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          placeholder="0.00"
          autoComplete="off"
          lead="$"
          boxClassName="h-12"
          className="text-lg tabular-nums"
          value={amount_text}
          onChange={(event) => {
            setAmountText(event.target.value);
            setAmountError(undefined);
          }}
          aria-invalid={error ? true : undefined}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => fill_in(owed)}
          >
            Full amount
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => fill_in(owed / 2)}
          >
            Half
          </Button>
          {!is_over && (
            <p className="ml-auto text-muted-foreground" aria-live="polite">
              Left after this:{" "}
              <span className="font-medium text-foreground tabular-nums">
                {format_money(round_money(owed - amount))}
              </span>
            </p>
          )}
        </div>
      </Field>

      <div className="flex flex-col gap-1.5">
        <p className="font-medium">Paid with</p>
        <Segmented
          label="Paid with"
          stretch
          size="lg"
          value={method}
          onChange={setMethod}
          options={PAYMENT_METHODS.map((value) => ({
            value,
            label: payment_label(value),
          }))}
        />
      </div>
    </form>
  );
}
