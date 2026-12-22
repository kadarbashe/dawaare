"use client";

import { useState, useTransition } from "react";
import toast from "react-hot-toast";
import { NO_ANSWER, try_action } from "@/app/inventory/try-action";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { format_count, format_date, format_slsh } from "@/lib/format";
import { RATE_FLOOR } from "../rate";
import { addExchangeRate } from "../server";

/** The shop's rate from dollars to shillings, and the box to change it. */
export default function ExchangeRate({
  saved,
}: {
  saved: { rate: number; updated_at: Date } | null;
}) {
  const [value, setValue] = useState("");
  // Every rate is too low while its first digits are typed, so the red text
  // waits until the box is left.
  const [left_box, setLeftBox] = useState(false);
  const [pending, startTransition] = useTransition();

  const typed = value.trim() === "" ? null : Number(value);
  const is_allowed =
    typed !== null && Number.isFinite(typed) && typed > RATE_FLOOR;
  const is_new = is_allowed && typed !== saved?.rate;
  const too_low = typed !== null && !is_allowed;
  // Why the button can't be pressed yet, shown next to it.
  const waiting_for =
    typed === null
      ? "Type a new rate to save it"
      : too_low
        ? `It has to be more than ${format_count(RATE_FLOOR)}`
        : is_new
          ? null
          : "This is already the saved rate";
  const example_rate = typed !== null && is_allowed ? typed : saved?.rate;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (typed === null || !is_new) return;
    startTransition(async () => {
      const result = await try_action(addExchangeRate(typed));
      if (result?.status === "success") {
        toast.success(result.message);
        setValue("");
        setLeftBox(false);
      } else {
        toast.error(result?.message ?? NO_ANSWER);
      }
    });
  };

  return (
    <Card>
      <CardHeader
        title="Exchange rate"
        note="Turns dollar prices into shillings in the terminal"
      />

      <div className="px-5 pb-5">
        {saved ? (
          <>
            <p className="text-2xl font-medium tracking-tight">
              $1 = {format_slsh(1, saved.rate)}
            </p>
            <p className="mt-1 text-faint">
              Last changed {format_date(saved.updated_at)}
            </p>
          </>
        ) : (
          <p className="text-muted-foreground">
            No rate is saved yet. Add one so the terminal can show totals in
            shillings.
          </p>
        )}
      </div>

      <form
        onSubmit={submit}
        className="flex flex-col gap-4 border-t border-border p-5"
      >
        <Field
          label="New rate"
          htmlFor="new-rate"
          hint={`Shillings for one dollar, more than ${format_count(RATE_FLOOR)}`}
          error={
            left_box &&
            too_low &&
            `The rate has to be more than ${format_count(RATE_FLOOR)}.`
          }
          className="max-w-xs"
        >
          <Input
            id="new-rate"
            type="number"
            inputMode="decimal"
            step="any"
            lead="$1 = SLSH"
            placeholder={String(saved?.rate ?? 10800)}
            autoComplete="off"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onBlur={() => setLeftBox(true)}
            aria-invalid={left_box && too_low ? true : undefined}
          />
        </Field>

        {example_rate !== undefined && (
          <p className="text-muted-foreground">
            {is_new ? "With this rate, a" : "A"} $10 sale is{" "}
            <span className="font-medium text-foreground">
              {format_slsh(10, example_rate)}
            </span>
            .
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" pending={pending} disabled={!is_new}>
            Save rate
          </Button>
          {waiting_for && !pending && (
            <p className="text-faint">{waiting_for}</p>
          )}
        </div>
      </form>
    </Card>
  );
}
