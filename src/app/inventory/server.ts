"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { requireSession, requireAdmin, AuthError } from "@/lib/auth-guard";
import { Prisma } from "@prisma/client";
import {
  is_low_stock_qty,
  parse_product_numbers,
  RuleError,
} from "@/lib/sale-rules";
import { delete_image_if_unused } from "./images";

interface ActionResult {
  status: string;
  message: string;
}

// Uploaded images are not deleted here when saving fails. The product dialog
// keeps the upload so the form can be resubmitted, and deletes it itself if
// it is closed unsaved. Deleting here used to remove a product's live image
// whenever an edit failed.

function read_text(form_data: FormData, name: string) {
  const value = form_data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

// Settings shows how many products each category has.
function refresh_pages(id?: string) {
  revalidatePath("/inventory");
  revalidatePath("/settings");
  if (id) revalidatePath(`/inventory/${id}`);
}

export async function createProduct(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const name = read_text(formData, "name");
  const sku = read_text(formData, "sku");
  const category = read_text(formData, "category");
  const image = read_text(formData, "image");
  const public_id = read_text(formData, "public_id");

  if (!name || !sku || !category || !image) {
    return { status: "error", message: "Fill in every field and add a photo." };
  }

  try {
    const { price, cost_price, stock_qty } = parse_product_numbers(
      formData.get("price"),
      formData.get("cost_price"),
      formData.get("stock_qty"),
    );

    await requireSession();

    const existingProduct = await prisma.product.findUnique({
      where: { sku },
    });

    if (existingProduct) {
      return {
        status: "error",
        message: `${existingProduct.name} already uses this SKU.`,
      };
    }

    const categoryRow = await prisma.itemsCategory.findUnique({
      where: { name: category },
    });
    if (!categoryRow) {
      return {
        status: "error",
        message: "That category no longer exists. Choose another one.",
      };
    }

    await prisma.$transaction([
      prisma.product.create({
        data: {
          name,
          sku,
          category,
          price,
          cost_price,
          stock_qty,
          is_low_stock: is_low_stock_qty(stock_qty),
          image,
          public_id,
        },
      }),
      prisma.itemsCategory.update({
        where: { id: categoryRow.id },
        data: { count: { increment: 1 } },
      }),
    ]);

    refresh_pages();
    return { status: "success", message: "Product saved" };
  } catch (error) {
    if (error instanceof AuthError || error instanceof RuleError) {
      return { status: "error", message: error.message };
    }
    console.error("Failed to create product:", error);

    return {
      status: "error",
      message: "The product couldn't be saved. Try again.",
    };
  }
}

export async function updateProduct(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const id = read_text(formData, "id");
  const name = read_text(formData, "name");
  const sku = read_text(formData, "sku");
  const category = read_text(formData, "category");
  const image = read_text(formData, "image");
  const public_id = read_text(formData, "public_id");

  if (!id || !name || !sku || !category || !image) {
    return { status: "error", message: "Fill in every field and add a photo." };
  }

  try {
    const { price, cost_price, stock_qty } = parse_product_numbers(
      formData.get("price"),
      formData.get("cost_price"),
      formData.get("stock_qty"),
    );

    await requireSession();

    const existing = await prisma.product.findUnique({
      where: { id },
      select: { sku: true, category: true, public_id: true },
    });
    if (!existing) {
      return { status: "error", message: "This product was deleted." };
    }

    if (sku !== existing.sku) {
      const skuTaken = await prisma.product.findUnique({
        where: { sku },
        select: { name: true },
      });
      if (skuTaken) {
        return {
          status: "error",
          message: `${skuTaken.name} already uses this SKU.`,
        };
      }
    }

    const updates: Prisma.PrismaPromise<unknown>[] = [
      prisma.product.update({
        where: { id },
        data: {
          name,
          sku,
          category,
          price,
          cost_price,
          stock_qty,
          is_low_stock: is_low_stock_qty(stock_qty),
          image,
          public_id,
        },
      }),
    ];

    // Category counts move only when the category actually changes, judged
    // against what is stored rather than what the form claims.
    if (category !== existing.category) {
      const newCategory = await prisma.itemsCategory.findUnique({
        where: { name: category },
      });
      if (!newCategory) {
        return {
          status: "error",
          message: "That category no longer exists. Choose another one.",
        };
      }

      updates.push(
        prisma.itemsCategory.updateMany({
          where: { name: existing.category, count: { gt: 0 } },
          data: { count: { decrement: 1 } },
        }),
        prisma.itemsCategory.update({
          where: { id: newCategory.id },
          data: { count: { increment: 1 } },
        }),
      );
    }

    await prisma.$transaction(updates);

    // Only now is the old photo safe to remove: the new one is saved.
    if (existing.public_id && existing.public_id !== public_id) {
      await delete_image_if_unused(existing.public_id);
    }

    refresh_pages(id);
    return { status: "success", message: "Product saved" };
  } catch (error) {
    if (error instanceof AuthError || error instanceof RuleError) {
      return { status: "error", message: error.message };
    }
    console.error("Failed to update product:", error);

    return {
      status: "error",
      message: "The product couldn't be saved. Try again.",
    };
  }
}

function has_sales_message(count: number) {
  return `This product is part of ${count} ${count === 1 ? "sale" : "sales"}, so it can't be deleted.`;
}

// Only products that were never sold can be deleted, for removing one that
// was added by mistake. Sale items reference products with ON DELETE
// RESTRICT, so a sale recorded between the check and the delete still makes
// the delete fail instead of leaving a sale without its product.
export async function deleteProduct(id: string): Promise<ActionResult> {
  if (!id) {
    return { status: "error", message: "Product ID is required." };
  }

  try {
    await requireAdmin();

    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        category: true,
        public_id: true,
        _count: { select: { sale_items: true } },
      },
    });
    if (!product) {
      return { status: "error", message: "This product was already deleted." };
    }

    if (product._count.sale_items > 0) {
      return {
        status: "error",
        message: has_sales_message(product._count.sale_items),
      };
    }

    await prisma.$transaction([
      prisma.product.delete({ where: { id } }),
      prisma.itemsCategory.updateMany({
        where: { name: product.category, count: { gt: 0 } },
        data: { count: { decrement: 1 } },
      }),
    ]);

    if (product.public_id) {
      await delete_image_if_unused(product.public_id);
    }

    refresh_pages();
    return { status: "success", message: "Product deleted" };
  } catch (error) {
    if (error instanceof AuthError) {
      return { status: "error", message: error.message };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return {
          status: "error",
          message: "This product was just sold, so it can't be deleted.",
        };
      }
      if (error.code === "P2025") {
        return {
          status: "error",
          message: "This product was already deleted.",
        };
      }
    }
    console.error("Failed to delete product:", error);

    return {
      status: "error",
      message: "The product couldn't be deleted. Try again.",
    };
  }
}
