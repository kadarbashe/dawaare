"use client";

import { useId, useState, useTransition } from "react";
import DialogModal from "./DialogModel";
import PhoneInput from "./PhoneInput";
import { Button } from "./ui/button";
import { Field, FormError } from "./ui/field";
import { Input, Textarea } from "./ui/input";
import { createCustomer } from "@/app/customers/server";
import type { Customer } from "@/utils/types";

interface CustomerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Gets the saved customer, before the dialog closes. */
  onCreated?: (customer: Customer) => void;
}

/** Adds a customer. Used on the customers page and during checkout. */
export default function CustomerDialog({
  isOpen,
  onClose,
  onCreated,
}: CustomerDialogProps) {
  const form_id = useId();
  const [saving, setSaving] = useState(false);

  return (
    <DialogModal
      isOpen={isOpen}
      onClose={onClose}
      title="New customer"
      max_width="max-w-lg"
      persistent
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={form_id} pending={saving}>
            Save customer
          </Button>
        </>
      }
    >
      <CustomerForm
        id={form_id}
        onSaving={setSaving}
        onSaved={(customer) => {
          onCreated?.(customer);
          onClose();
        }}
      />
    </DialogModal>
  );
}

// Separate from the dialog so its fields start empty each time it opens.
function CustomerForm({
  id,
  onSaving,
  onSaved,
}: {
  id: string;
  onSaving: (saving: boolean) => void;
  onSaved: (customer: Customer) => void;
}) {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form_data = new FormData(event.currentTarget);

    onSaving(true);
    startTransition(async () => {
      const result = await createCustomer(null, form_data);
      onSaving(false);
      if (result.success && result.customer) {
        onSaved(result.customer);
      } else {
        setError(result.error);
      }
    });
  };

  return (
    <form id={id} onSubmit={submit} className="flex flex-col gap-4">
      <FormError>{error}</FormError>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor={`${id}-name`}>
          <Input id={`${id}-name`} name="name" autoComplete="off" required />
        </Field>
        <Field label="Phone" htmlFor={`${id}-phone`}>
          <PhoneInput
            id={`${id}-phone`}
            name="phone"
            value={phone}
            onChange={setPhone}
            required
          />
        </Field>
      </div>

      <Field label="Email" htmlFor={`${id}-email`} optional>
        <Input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="off"
        />
      </Field>
      <Field label="Address" htmlFor={`${id}-address`} optional>
        <Textarea id={`${id}-address`} name="address" rows={2} />
      </Field>
      <Field label="Notes" htmlFor={`${id}-notes`} optional>
        <Textarea id={`${id}-notes`} name="notes" rows={2} />
      </Field>
    </form>
  );
}
