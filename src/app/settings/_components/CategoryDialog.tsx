"use client";

import { useId, useState, useTransition } from "react";
import toast from "react-hot-toast";
import { NO_ANSWER, try_action } from "@/app/inventory/try-action";
import DialogModal from "@/components/DialogModel";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { add_category, edit_category } from "../server";

type Category = { id: string; name: string };

/** Adds a category, or renames the one it is given. */
export default function CategoryDialog({
  isOpen,
  onClose,
  category,
}: {
  isOpen: boolean;
  onClose: () => void;
  category?: Category;
}) {
  const form_id = useId();
  const [saving, setSaving] = useState(false);

  return (
    <DialogModal
      isOpen={isOpen}
      onClose={onClose}
      title={category ? "Rename category" : "New category"}
      description={
        category ? "Its products move to the new name with it." : undefined
      }
      max_width="max-w-md"
      persistent
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={form_id} pending={saving}>
            {category ? "Save name" : "Add category"}
          </Button>
        </>
      }
    >
      <CategoryForm
        id={form_id}
        category={category}
        onSaving={setSaving}
        onSaved={onClose}
      />
    </DialogModal>
  );
}

// Separate from the dialog so it starts fresh each time it opens.
function CategoryForm({
  id,
  category,
  onSaving,
  onSaved,
}: {
  id: string;
  category?: Category;
  onSaving: (saving: boolean) => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;

    const form_data = new FormData();
    form_data.set("category_name", name);
    if (category) form_data.set("category_id", category.id);

    const save = category ? edit_category : add_category;
    onSaving(true);
    startTransition(async () => {
      const result = await try_action(
        save({ status: "idle", message: "" }, form_data),
      );
      onSaving(false);
      if (result?.status === "success") {
        toast.success(result.message);
        onSaved();
      } else {
        setError(result?.message ?? NO_ANSWER);
      }
    });
  };

  return (
    <form id={id} onSubmit={submit} className="flex flex-col gap-4">
      <FormError>{error}</FormError>
      <Field
        label="Name"
        htmlFor={`${id}-name`}
        hint="Saved in small letters, like phones"
      >
        <Input
          id={`${id}-name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="off"
          required
        />
      </Field>
    </form>
  );
}
