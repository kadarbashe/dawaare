"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ImagePlus, Loader2, ScanBarcode, X } from "lucide-react";
import toast from "react-hot-toast";
import DialogModal from "@/components/DialogModel";
import SimpleDropdown from "@/components/ui/SimpleDropdown";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { round_money } from "@/lib/sale-rules";
import type { ItemsCategory, Product } from "@/utils/types";
import { category_label, margin_text } from "../labels";
import {
  discard_photo,
  PHOTO_ACCEPT,
  PHOTO_HINT,
  photo_problem,
  upload_photo,
  UPLOAD_FAILED,
} from "../photo";
import { createProduct, updateProduct } from "../server";
import { NO_ANSWER, try_action } from "../try-action";

// Loaded when somebody scans, so the list doesn't carry the barcode reader.
const Scanner = dynamic(
  () => import("@yudiel/react-qr-scanner").then((module) => module.Scanner),
  { ssr: false },
);

interface ProductDialogProps {
  isOpen: boolean;
  onClose: () => void;
  categories: ItemsCategory[];
  /** Admins can add a category when there are none; sellers have to ask. */
  is_admin: boolean;
  /** The product to change. Leave it out to add a new one. */
  product?: Product;
}

/** Adds a product or changes one. */
export default function ProductDialog({
  isOpen,
  onClose,
  categories,
  is_admin,
  product,
}: ProductDialogProps) {
  const form_id = useId();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  // Every photo uploaded since the dialog opened. Whatever isn't saved gets
  // deleted when it closes. The product's current photo is never in here, so
  // removing it and then cancelling changes nothing.
  const [uploads, setUploads] = useState<string[]>([]);

  const finish = (saved_public_id?: string) => {
    uploads
      .filter((public_id) => public_id !== saved_public_id)
      .forEach(discard_photo);
    setUploads([]);
    setUploading(false);
    onClose();
  };

  const no_categories = categories.length === 0;

  return (
    <DialogModal
      isOpen={isOpen}
      // Closing halfway through a save would delete the photo being saved.
      onClose={() => {
        if (!saving) finish();
      }}
      title={product ? "Edit product" : "New product"}
      persistent
      footer={
        <>
          {(uploading || no_categories) && (
            <p className="mr-auto text-faint">
              {no_categories
                ? "A product needs a category"
                : "The photo is still uploading"}
            </p>
          )}
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => finish()}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={form_id}
            pending={saving}
            disabled={uploading || no_categories}
          >
            Save product
          </Button>
        </>
      }
    >
      <ProductForm
        id={form_id}
        product={product}
        categories={categories}
        is_admin={is_admin}
        busy={saving || uploading}
        uploading={uploading}
        onSaving={setSaving}
        onUploading={setUploading}
        onUploaded={(public_id) => setUploads((list) => [...list, public_id])}
        onSaved={finish}
      />
    </DialogModal>
  );
}

type Values = {
  name: string;
  sku: string;
  category: string;
  cost: string;
  price: string;
  stock: string;
};

type Problems = Partial<Record<keyof Values | "photo", string>>;

// In the order they appear, so the first problem is the one that gets focus.
const field_order = [
  "photo",
  "name",
  "sku",
  "category",
  "cost",
  "price",
  "stock",
] as const;

function to_number(value: string) {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** The rules the server applies, checked first so mistakes show in place. */
function find_problems(values: Values, has_photo: boolean): Problems {
  const problems: Problems = {};
  const cost = to_number(values.cost);
  const price = to_number(values.price);
  const stock = to_number(values.stock);

  if (!has_photo) problems.photo = "Add a photo of the product.";
  if (values.name.trim() === "") problems.name = "Enter the product's name.";
  if (values.sku.trim() === "") problems.sku = "Enter or scan the SKU.";
  if (values.category === "") problems.category = "Choose a category.";

  if (cost === null) problems.cost = "Enter what it costs you.";
  else if (cost < 0) problems.cost = "Cost can't be negative.";

  if (price === null) problems.price = "Enter the selling price.";
  else if (price < 0) problems.price = "Price can't be negative.";
  else if (cost !== null && round_money(price) < round_money(cost)) {
    problems.price = "Price is under the cost.";
  }

  if (stock === null) problems.stock = "Enter how many you have.";
  else if (!Number.isInteger(stock) || stock < 0) {
    problems.stock = "Use a whole number, 0 or more.";
  }

  return problems;
}

// Separate from the dialog so it starts fresh each time it opens.
function ProductForm({
  id,
  product,
  categories,
  is_admin,
  busy,
  uploading,
  onSaving,
  onUploading,
  onUploaded,
  onSaved,
}: {
  id: string;
  product?: Product;
  categories: ItemsCategory[];
  is_admin: boolean;
  busy: boolean;
  uploading: boolean;
  onSaving: (saving: boolean) => void;
  onUploading: (uploading: boolean) => void;
  onUploaded: (public_id: string) => void;
  onSaved: (public_id: string) => void;
}) {
  const [values, setValues] = useState<Values>({
    name: product?.name ?? "",
    sku: product?.sku ?? "",
    category: product?.category ?? "",
    cost: product ? String(product.cost_price) : "",
    price: product ? String(product.price) : "",
    stock: product ? String(product.stock_qty) : "",
  });
  const [photo, setPhoto] = useState({
    url: product?.image ?? "",
    public_id: product?.public_id ?? "",
  });
  // What the square shows: the saved photo, or the chosen file straight away
  // while it uploads.
  const [preview, setPreview] = useState(product?.image ?? "");
  const [photo_error, setPhotoError] = useState<string>();
  const [scanning, setScanning] = useState(false);
  const [scan_error, setScanError] = useState<string>();
  const [server_error, setServerError] = useState<string>();
  const [tried, setTried] = useState(false);
  // Typing "150" passes through 1 and 15, which would flash the under-cost
  // warning, so it waits until the price box is left once.
  const [price_left, setPriceLeft] = useState(false);
  const [, startTransition] = useTransition();
  const file_input = useRef<HTMLInputElement>(null);
  const is_open = useRef(true);

  useEffect(() => {
    is_open.current = true;
    return () => {
      is_open.current = false;
    };
  }, []);

  useEffect(() => {
    if (!preview.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const problems = find_problems(values, photo.url !== "");
  const shown: Problems = tried ? problems : {};
  const cost = to_number(values.cost);
  const price = to_number(values.price);
  const has_margin = cost !== null && price !== null && price >= cost;
  const price_error =
    shown.price ??
    (price_left && cost !== null && price !== null ? problems.price : undefined);

  const change = (field: keyof Values, value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  const choose_photo = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Lets the same file be chosen again after a failed upload.
    event.target.value = "";
    if (!file) return;

    const problem = photo_problem(file);
    if (problem) {
      setPhotoError(problem);
      return;
    }

    setPhotoError(undefined);
    setPreview(URL.createObjectURL(file));
    onUploading(true);
    const uploaded = await upload_photo(file);

    if (!is_open.current) {
      if (uploaded) discard_photo(uploaded.publicId);
      return;
    }

    onUploading(false);
    if (!uploaded) {
      setPreview(photo.url);
      setPhotoError(UPLOAD_FAILED);
      return;
    }
    setPhoto({ url: uploaded.url, public_id: uploaded.publicId });
    onUploaded(uploaded.publicId);
  };

  const remove_photo = () => {
    setPreview("");
    setPhoto({ url: "", public_id: "" });
    setPhotoError(undefined);
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    const form = event.currentTarget;
    setTried(true);
    const first_problem = field_order.find((field) => problems[field]);
    if (first_problem) {
      document.getElementById(`${id}-${first_problem}`)?.focus();
      return;
    }

    const form_data = new FormData();
    if (product) form_data.set("id", product.id);
    form_data.set("name", values.name);
    form_data.set("sku", values.sku);
    form_data.set("category", values.category);
    form_data.set("cost_price", values.cost);
    form_data.set("price", values.price);
    form_data.set("stock_qty", values.stock);
    form_data.set("image", photo.url);
    form_data.set("public_id", photo.public_id);

    const save = product ? updateProduct : createProduct;
    setServerError(undefined);
    onSaving(true);
    startTransition(async () => {
      const result = await try_action(save(null, form_data));
      onSaving(false);
      if (result?.status === "success") {
        toast.success(result.message);
        onSaved(photo.public_id);
        return;
      }
      setServerError(result?.message ?? NO_ANSWER);
      form.scrollIntoView({ block: "start" });
    });
  };

  return (
    <form
      id={id}
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-4"
    >
      <FormError>{server_error}</FormError>

      <Field
        label="Photo"
        htmlFor={`${id}-photo`}
        hint={PHOTO_HINT}
        error={photo_error ?? shown.photo}
      >
        <div className="flex items-center gap-4">
          <div className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-muted text-faint">
            {preview ? (
              <Image
                src={preview}
                alt=""
                fill
                sizes="96px"
                className="object-cover"
              />
            ) : (
              <ImagePlus className="size-5" aria-hidden />
            )}
            {uploading && (
              <span className="absolute inset-0 grid place-items-center bg-card/70 text-foreground">
                <Loader2 className="size-5 animate-spin" aria-hidden />
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={file_input}
              type="file"
              accept={PHOTO_ACCEPT}
              onChange={choose_photo}
              className="hidden"
              tabIndex={-1}
              aria-hidden
            />
            <Button
              id={`${id}-photo`}
              variant="outline"
              type="button"
              disabled={busy}
              onClick={() => file_input.current?.click()}
            >
              {uploading
                ? "Uploading"
                : preview
                  ? "Change photo"
                  : "Choose photo"}
            </Button>
            {preview && !uploading && (
              <Button
                variant="ghost"
                type="button"
                disabled={busy}
                onClick={remove_photo}
              >
                Remove
              </Button>
            )}
          </div>
        </div>
      </Field>

      <Field label="Name" htmlFor={`${id}-name`} error={shown.name}>
        <Input
          id={`${id}-name`}
          value={values.name}
          onChange={(event) => change("name", event.target.value)}
          aria-invalid={shown.name ? true : undefined}
          autoComplete="off"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="SKU"
          htmlFor={`${id}-sku`}
          hint="Type it, or scan the barcode"
          error={scan_error ?? shown.sku}
        >
          <Input
            id={`${id}-sku`}
            value={values.sku}
            onChange={(event) => change("sku", event.target.value)}
            onKeyDown={(event) => {
              // A handheld scanner types the code and then presses Enter,
              // which would try to save a half-filled form.
              if (event.key === "Enter") event.preventDefault();
            }}
            aria-invalid={shown.sku ? true : undefined}
            autoComplete="off"
            className="font-mono"
            trail={
              <Button
                variant="ghost"
                size="icon-xs"
                type="button"
                className="-mr-1.5"
                aria-label={
                  scanning ? "Stop scanning" : "Scan with the camera"
                }
                title={scanning ? "Stop scanning" : "Scan with the camera"}
                onClick={() => {
                  setScanError(undefined);
                  setScanning(!scanning);
                }}
              >
                {scanning ? <X aria-hidden /> : <ScanBarcode aria-hidden />}
              </Button>
            }
          />
        </Field>

        <Field
          label="Category"
          htmlFor={`${id}-category`}
          error={shown.category}
        >
          {categories.length === 0 ? (
            <p className="text-muted-foreground">
              There are no categories yet.{" "}
              {is_admin ? (
                <Link
                  href="/settings?tab=shop"
                  className="text-primary-text underline-offset-4 hover:underline"
                >
                  Add one in Settings
                </Link>
              ) : (
                "Ask an admin to add one in Settings."
              )}
            </p>
          ) : (
            <SimpleDropdown
              id={`${id}-category`}
              options={categories.map((category) => ({
                id: category.id,
                label: category_label(category.name),
                value: category.name,
              }))}
              value={values.category}
              onChange={(value) => change("category", value)}
              placeholder="Choose a category"
              invalid={Boolean(shown.category)}
            />
          )}
        </Field>
      </div>

      {scanning && (
        <div className="h-56 overflow-hidden rounded-lg border border-border bg-muted">
          <Scanner
            onScan={(codes) => {
              const code = codes[0]?.rawValue;
              if (!code) return;
              change("sku", code);
              setScanning(false);
            }}
            onError={() => {
              setScanning(false);
              setScanError(
                "The camera didn't open. Allow camera access, or type the SKU.",
              );
            }}
            components={{ finder: true }}
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Cost" htmlFor={`${id}-cost`} error={shown.cost}>
          <Input
            id={`${id}-cost`}
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            lead="$"
            placeholder="0.00"
            value={values.cost}
            onChange={(event) => change("cost", event.target.value)}
            onBlur={() => {
              if (price !== null) setPriceLeft(true);
            }}
            aria-invalid={shown.cost ? true : undefined}
          />
        </Field>

        <Field
          label="Price"
          htmlFor={`${id}-price`}
          error={price_error}
          hint={has_margin && `Margin ${margin_text(price, cost)}`}
        >
          <Input
            id={`${id}-price`}
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            lead="$"
            placeholder="0.00"
            value={values.price}
            onChange={(event) => change("price", event.target.value)}
            onBlur={() => setPriceLeft(true)}
            aria-invalid={price_error ? true : undefined}
          />
        </Field>

        <Field label="In stock" htmlFor={`${id}-stock`} error={shown.stock}>
          <Input
            id={`${id}-stock`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            placeholder="0"
            value={values.stock}
            onChange={(event) => change("stock", event.target.value)}
            aria-invalid={shown.stock ? true : undefined}
          />
        </Field>
      </div>
    </form>
  );
}
