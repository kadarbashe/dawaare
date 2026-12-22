"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { category_label } from "@/app/inventory/labels";
import { NO_ANSWER, try_action } from "@/app/inventory/try-action";
import AlertWindow from "@/components/AlertWindow";
import DialogModal from "@/components/DialogModel";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState } from "@/components/ui/card";
import { plural } from "@/lib/format";
import { deleteCategory } from "../server";
import CategoryDialog from "./CategoryDialog";

export type Category = { id: string; name: string; product_count: number };

export default function Categories({ categories }: { categories: Category[] }) {
  // The open dialog. "add" has no category to go with it.
  const [editing, setEditing] = useState<Category | "add" | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [pending, startTransition] = useTransition();

  const confirm_delete = () => {
    if (!deleting || pending) return;
    startTransition(async () => {
      const result = await try_action(deleteCategory(deleting.id));
      if (result?.status === "success") {
        toast.success(result.message);
      } else {
        // Says so when a product was put in the category just now.
        toast.error(result?.message ?? NO_ANSWER);
      }
      setDeleting(null);
    });
  };

  const add_button = (
    <Button variant="outline" onClick={() => setEditing("add")}>
      <Plus aria-hidden />
      Add category
    </Button>
  );
  const deleting_name = deleting ? category_label(deleting.name) : "";
  const in_use = deleting !== null && deleting.product_count > 0;

  return (
    <Card>
      <CardHeader
        title="Categories"
        note="Every product belongs to one"
        action={categories.length > 0 && add_button}
      />

      {categories.length === 0 ? (
        <EmptyState
          title="No categories yet"
          body="Add one, like phones or chargers, before you add products."
          action={add_button}
          className="border-t border-border"
        />
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {categories.map((category) => {
            const name = category_label(category.name);
            return (
              <li
                key={category.id}
                className="flex min-h-12 items-center gap-3 py-1.5 pr-3 pl-5"
              >
                <span className="min-w-0 flex-1 truncate font-medium">
                  {name}
                </span>
                <span className="text-faint tabular-nums">
                  {plural(category.product_count, "product")}
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Rename ${name}`}
                    title="Rename"
                    onClick={() => setEditing(category)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${name}`}
                    title="Delete"
                    onClick={() => setDeleting(category)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <CategoryDialog
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        category={editing === "add" || editing === null ? undefined : editing}
      />

      <AlertWindow
        isOpen={deleting !== null && !in_use}
        onClose={() => setDeleting(null)}
        onConfirm={confirm_delete}
        title={`Delete ${deleting_name}?`}
        description="No product uses this category. This can't be undone."
        confirmText="Delete category"
        pending={pending}
      />

      <DialogModal
        isOpen={in_use}
        onClose={() => setDeleting(null)}
        title={`${deleting_name} can't be deleted yet`}
        max_width="max-w-md"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Close
            </Button>
            {deleting && (
              <Button asChild>
                <Link
                  href={`/inventory?category=${encodeURIComponent(deleting.name)}`}
                >
                  Show the products
                </Link>
              </Button>
            )}
          </>
        }
      >
        <p className="text-pretty text-muted-foreground">
          {deleting &&
            plural(
              deleting.product_count,
              "product still uses it. Move it to another category first.",
              "products still use it. Move them to another category first.",
            )}
        </p>
      </DialogModal>
    </Card>
  );
}
