"use client";

import { useId, useState, useTransition } from "react";
import { Check, Copy, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { NO_ANSWER, try_action } from "@/app/inventory/try-action";
import DialogModal from "@/components/DialogModel";
import PhoneInput from "@/components/PhoneInput";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { addSellerAction } from "../authentication";

type NewSeller = { first_name: string; email: string; password: string };

/** Adds a seller, then shows their first password until it is closed. */
export default function AddSeller() {
  const form_id = useId();
  const [is_open, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  // Only ever kept here, and gone once the dialog closes.
  const [added, setAdded] = useState<NewSeller | null>(null);

  const close = () => {
    // The password would be lost if the dialog closed before it arrived.
    if (saving) return;
    setIsOpen(false);
    setAdded(null);
  };

  return (
    <>
      <Button onClick={() => setIsOpen(true)}>
        <Plus aria-hidden />
        Add seller
      </Button>

      <DialogModal
        isOpen={is_open}
        onClose={close}
        title={added ? "Seller added" : "New seller"}
        description={
          added
            ? undefined
            : "Sellers can use the terminal and add products. They can't change shop settings."
        }
        max_width="max-w-lg"
        persistent
        footer={
          added ? (
            <Button onClick={close}>Done</Button>
          ) : (
            <>
              <Button variant="outline" disabled={saving} onClick={close}>
                Cancel
              </Button>
              <Button type="submit" form={form_id} pending={saving}>
                Add seller
              </Button>
            </>
          )
        }
      >
        {added ? (
          <FirstPassword seller={added} />
        ) : (
          <SellerForm id={form_id} onSaving={setSaving} onAdded={setAdded} />
        )}
      </DialogModal>
    </>
  );
}

function SellerForm({
  id,
  onSaving,
  onAdded,
}: {
  id: string;
  onSaving: (saving: boolean) => void;
  onAdded: (seller: NewSeller) => void;
}) {
  const [first_name, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const form_data = new FormData(event.currentTarget);
    setError(undefined);
    onSaving(true);
    startTransition(async () => {
      const result = await try_action(addSellerAction(null, form_data));
      onSaving(false);
      if (result?.success && result.temporaryPassword) {
        onAdded({
          first_name: first_name.trim(),
          email: email.trim().toLowerCase(),
          password: result.temporaryPassword,
        });
      } else {
        setError(result?.error ?? NO_ANSWER);
      }
    });
  };

  return (
    <form id={id} onSubmit={submit} className="flex flex-col gap-4">
      <FormError>{error}</FormError>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" htmlFor={`${id}-first`}>
          <Input
            id={`${id}-first`}
            name="firstName"
            autoComplete="off"
            value={first_name}
            onChange={(event) => setFirstName(event.target.value)}
            required
          />
        </Field>
        <Field label="Last name" htmlFor={`${id}-last`}>
          <Input
            id={`${id}-last`}
            name="lastName"
            autoComplete="off"
            required
          />
        </Field>
        <Field
          label="Email"
          htmlFor={`${id}-email`}
          hint="They sign in with this"
        >
          <Input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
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
    </form>
  );
}

/** False when the browser doesn't allow it, which it may not on plain http. */
async function copy_text(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function FirstPassword({ seller }: { seller: NewSeller }) {
  const id = useId();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (await copy_text(seller.password)) {
      setCopied(true);
    } else {
      toast.error("Copying didn't work. Select the password and copy it.");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-pretty text-muted-foreground">
        Give {seller.first_name} this password. It is shown once, so copy it or
        write it down before you close this.
      </p>

      <Field
        label="Temporary password"
        htmlFor={id}
        hint={`Signs in as ${seller.email}. They can change the password in Settings.`}
      >
        <div className="flex gap-2">
          {/* Mono, so letters and numbers that look alike can be told apart. */}
          <Input
            id={id}
            value={seller.password}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
            className="font-mono"
          />
          <Button variant="outline" className="w-24" onClick={copy}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </Field>
    </div>
  );
}
