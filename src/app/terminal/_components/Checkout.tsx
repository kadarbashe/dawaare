"use client";

import { useEffect, useEffectEvent, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";
import { Receipt, ReceiptLine, ReceiptRule } from "@/components/Receipt";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Segmented } from "@/components/ui/segmented";
import { format_money, format_slsh, payment_label } from "@/lib/format";
import { PAYMENT_METHODS, round_money } from "@/lib/sale-rules";
import { cn } from "@/lib/utils";
import { submitSale, type ActionState } from "../actions";
import { useTerminal, type PaymentMode } from "../_context/TerminalContext";
import { line_problem, parse_money } from "../_lib/cart";
import CustomerPicker from "./CustomerPicker";
import { RepaymentDate, RepaymentShortcuts } from "./RepaymentDate";

const NO_ANSWER =
  "The server didn't answer. Check the connection, then open Sales in another tab to see if this sale was saved before you try again.";

const method_options = PAYMENT_METHODS.map((method) => ({
  value: method,
  label: payment_label(method),
}));

/** Who is buying, how they pay, and the button that saves the sale. */
export default function Checkout({
  onSold,
}: {
  /** Called once a sale is saved and the till is ready for the next one. */
  onSold: () => void;
}) {
  const {
    lines,
    total,
    exchange_rate,
    customer,
    payment_method,
    setPaymentMethod,
    payment_mode,
    setPaymentMode,
    paid_now,
    setPaidNow,
    repay_by,
    setRepayBy,
    note,
    setNote,
    saving,
    startSaving,
    resetSale,
  } = useTerminal();
  const router = useRouter();
  const id = useId();
  const [failure, setFailure] = useState<{
    message: string;
    sale: string;
  } | null>(null);

  const on_credit = payment_mode === "credit" && customer !== null;
  // An empty box means nothing is paid now. The server reads a missing amount
  // as paid in full, so the exact figure on screen is always sent.
  const paid = !on_credit
    ? total
    : paid_now.trim() === ""
      ? 0
      : parse_money(paid_now);
  const paid_error =
    paid === null
      ? "Type an amount, like 20 or 20.50"
      : paid > total
        ? `Can't be more than ${format_money(total)}`
        : undefined;
  const left = paid === null || paid_error ? null : round_money(total - paid);

  const blocked =
    lines.length === 0
      ? "Add a product to start a sale."
      : (lines.map(line_problem).find((problem) => problem !== null) ??
        (paid_error
          ? "Check the amount paid now."
          : left !== null && left > 0 && !repay_by
            ? "Choose when the rest will be paid."
            : null));

  const cart_payload = JSON.stringify(
    lines.map((line) => ({
      product: { id: line.id, price: line.price },
      quantity: line.quantity,
    })),
  );
  // A message about a sale goes away once that sale has been changed.
  const sale = `${cart_payload} ${customer?.id} ${payment_method} ${paid} ${repay_by?.getTime()}`;
  const error = failure?.sale === sale ? failure.message : undefined;

  const complete = () => {
    if (saving) return;
    if (blocked || paid === null) {
      toast.error(blocked ?? "Check the amount paid now.", { id: "till" });
      return;
    }

    const form_data = new FormData();
    form_data.set("cart_payload", cart_payload);
    form_data.set("payment_method", payment_method);
    form_data.set("amount_paid", String(paid));
    if (customer) form_data.set("customer_id", customer.id);
    if (left && repay_by) {
      form_data.set("repayment_date", repay_by.toISOString());
    }
    if (note) form_data.set("notes", note);

    setFailure(null);
    startSaving(async () => {
      let result: ActionState;
      try {
        result = await submitSale(null, form_data);
      } catch {
        setFailure({ message: NO_ANSWER, sale });
        return;
      }

      if (result?.success) {
        toast.success(`Sale saved, ${format_money(result.total ?? total)}`, {
          id: "till",
        });
        resetSale();
        onSold();
        return;
      }

      setFailure({
        message: result?.error ?? "The sale wasn't saved. Try again.",
        sale,
      });
      // Someone else may have sold or changed the same product meanwhile. This
      // shows the stock and prices as they are now and leaves the cart alone.
      router.refresh();
    });
  };

  const on_shortcut = useEffectEvent(() => complete());

  useEffect(() => {
    const handle_key = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('[role="dialog"], [role="alertdialog"]')) return;

      event.preventDefault();
      // From a price or quantity in the cart this only saves the figure. The
      // cashier sees the new total first and completes with a second press.
      if (event.repeat || target?.closest("[data-draft]")) return;
      on_shortcut();
    };
    window.addEventListener("keydown", handle_key);
    return () => window.removeEventListener("keydown", handle_key);
  }, []);

  return (
    <>
      <div
        className={cn(
          "shrink-0 px-4 pt-5 transition-opacity duration-150 ease-soft md:px-6",
          saving && "opacity-60",
        )}
      >
        <Receipt>
          {lines.length === 0 ? (
            <p className="py-0.5 text-center text-faint">Nothing rung up yet</p>
          ) : (
            // Short screens keep the total and the payment choices in reach;
            // the list of items is what gives way.
            <ul className="-mr-3 overflow-y-auto pr-3 lg:max-h-[max(4.5rem,calc(100dvh-46rem))]">
              {lines.map((line) => (
                <li key={line.id}>
                  <ReceiptLine
                    label={
                      <span className="flex gap-1.5">
                        <span className="truncate">{line.name}</span>
                        <span className="shrink-0 tabular-nums">
                          × {line.quantity}
                        </span>
                      </span>
                    }
                    value={format_money(line.total)}
                  />
                </li>
              ))}
            </ul>
          )}

          <ReceiptRule />

          <div className="flex items-baseline justify-between gap-4">
            <span className="text-base font-medium">Total</span>
            <span className="truncate font-mono text-2xl font-medium tabular-nums">
              {format_money(total)}
            </span>
          </div>
          <p className="mt-0.5 text-right text-sm text-faint">
            {exchange_rate ? (
              <span className="font-mono tabular-nums">
                {format_slsh(total, exchange_rate)}
              </span>
            ) : (
              <Link
                href="/settings"
                className="text-primary-text underline-offset-4 hover:underline"
              >
                Set the exchange rate in Settings
              </Link>
            )}
          </p>

          {on_credit && (
            <div className="mt-3">
              <ReceiptLine
                label="Paid now"
                value={
                  paid === null || paid_error ? "Not set" : format_money(paid)
                }
              />
              <ReceiptLine
                label="Left to pay"
                value={
                  left === null ? (
                    "Not set"
                  ) : (
                    <span className={cn(left > 0 && "text-danger")}>
                      {format_money(left)}
                    </span>
                  )
                }
              />
            </div>
          )}
        </Receipt>
      </div>

      <div
        inert={saving}
        className={cn(
          "flex flex-col gap-4 px-4 py-5 transition-opacity duration-150 ease-soft md:px-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto",
          saving && "opacity-60",
        )}
      >
        <CustomerPicker />

        <Segmented
          label="Payment method"
          stretch
          size="lg"
          className="shrink-0"
          options={method_options}
          value={payment_method}
          onChange={setPaymentMethod}
        />

        <div className="flex flex-col gap-1.5">
          <Segmented<PaymentMode>
            label="Payment"
            stretch
            size="lg"
            className="shrink-0"
            options={[
              { value: "full", label: "Paid in full" },
              { value: "credit", label: "On credit", disabled: !customer },
            ]}
            value={on_credit ? "credit" : "full"}
            onChange={setPaymentMode}
          />
          {!customer && (
            <p className="text-xs text-faint">
              Choose a customer to sell on credit
            </p>
          )}
        </div>

        {on_credit && (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 items-start gap-3">
              <Field
                label="Paid now"
                htmlFor={`${id}-paid`}
                error={paid_error}
                hint={
                  left === 0 && total > 0
                    ? "This covers the whole total"
                    : undefined
                }
              >
                <Input
                  id={`${id}-paid`}
                  lead="$"
                  inputMode="decimal"
                  autoComplete="off"
                  className="tabular-nums"
                  aria-invalid={paid_error ? true : undefined}
                  value={paid_now}
                  onChange={(event) => setPaidNow(event.target.value)}
                  onFocus={(event) => {
                    const box = event.currentTarget;
                    requestAnimationFrame(() => box.select());
                  }}
                  onBlur={() => {
                    if (paid !== null) setPaidNow(paid.toFixed(2));
                  }}
                />
              </Field>
              <Field label="Pay the rest by" htmlFor={`${id}-repay`}>
                <RepaymentDate
                  id={`${id}-repay`}
                  value={repay_by}
                  onChange={setRepayBy}
                />
              </Field>
            </div>
            <RepaymentShortcuts onChange={setRepayBy} />
          </div>
        )}

        {note === null ? (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 self-start"
            onClick={() => setNote("")}
          >
            <Plus aria-hidden />
            Add a note
          </Button>
        ) : (
          <Field
            label="Note"
            htmlFor={`${id}-note`}
            action={
              <Button variant="ghost" size="xs" onClick={() => setNote(null)}>
                Remove note
              </Button>
            }
          >
            <Textarea
              id={`${id}-note`}
              rows={2}
              autoFocus
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-2 border-t border-border px-4 pt-3 pb-4 md:px-6">
        <FormError>{error}</FormError>
        {blocked && !saving && (
          <p id={`${id}-blocked`} className="text-sm text-muted-foreground">
            {blocked}
          </p>
        )}
        <Button
          size="xl"
          className="w-full"
          pending={saving}
          disabled={blocked !== null}
          aria-describedby={blocked ? `${id}-blocked` : undefined}
          onClick={complete}
        >
          {saving ? (
            "Saving sale"
          ) : (
            <>
              Complete sale
              <span className="tabular-nums">{format_money(total)}</span>
              <Kbd className="border-primary-foreground/35 text-primary-foreground max-lg:hidden">
                Ctrl Enter
              </Kbd>
            </>
          )}
        </Button>
      </div>
    </>
  );
}
