"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { requireAdmin, AuthError } from "@/lib/auth-guard";
import { format_count } from "@/lib/format";
import { RATE_FLOOR } from "./rate";

export type ActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

export async function add_category(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let name = formData.get("category_name") as string;

  if (!name || name.trim() === "") {
    return { status: "error", message: "Enter a name for the category." };
  }

  name = name.toLowerCase().trim();

  try {
    await requireAdmin();

    const existingCategory = await prisma.itemsCategory.findUnique({
      where: { name },
    });

    if (existingCategory) {
      return { status: "error", message: `There is already a category called ${name}.` };
    }

    await prisma.itemsCategory.create({
      data: {
        name: name,
        count: 0,
      },
    });

    revalidatePath("/settings");
    return { status: "success", message: "Category added" };
  } catch (error) {
    if (error instanceof AuthError) {
      return { status: "error", message: error.message };
    }
    console.error("Failed to add category:", error);
    return {
      status: "error",
      message: "The category couldn't be added. Try again.",
    };
  }
}

export async function edit_category(
  prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let name = formData.get("category_name") as string;
  const id = formData.get("category_id") as string;

  if (!id || !name || name.trim() === "") {
    return { status: "error", message: "Enter a name for the category." };
  }

  name = name.toLowerCase().trim();

  try {
    await requireAdmin();

    const existingCategory = await prisma.itemsCategory.findUnique({
      where: { id },
    });

    if (!existingCategory) {
      return { status: "error", message: "This category was already deleted." };
    }

    if (existingCategory.name === name) {
      return { status: "success", message: "Category renamed" };
    }

    const nameTaken = await prisma.itemsCategory.findUnique({
      where: { name },
    });
    if (nameTaken) {
      return { status: "error", message: `There is already a category called ${name}.` };
    }

    // Products store the category by name, so they have to move with it.
    await prisma.$transaction([
      prisma.itemsCategory.update({
        where: { id },
        data: { name },
      }),
      prisma.product.updateMany({
        where: { category: existingCategory.name },
        data: { category: name },
      }),
    ]);

    revalidatePath("/settings");
    revalidatePath("/inventory");
    return { status: "success", message: "Category renamed" };
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return { status: "error", message: error.message };
    }
    console.error("Failed to update category:", error);
    return {
      status: "error",
      message: "The category couldn't be renamed. Try again.",
    };
  }
}

export async function deleteCategory(id: string): Promise<ActionState> {
  if (!id) {
    return { status: "error", message: "Category ID is required" };
  }

  try {
    await requireAdmin();

    const existingCategory = await prisma.itemsCategory.findUnique({
      where: { id },
    });

    if (!existingCategory) {
      return { status: "error", message: "This category was already deleted." };
    }

    // Counted from the products themselves; the stored count can drift.
    const productCount = await prisma.product.count({
      where: { category: existingCategory.name },
    });
    if (productCount > 0) {
      return {
        status: "error",
        message: `${productCount} ${productCount === 1 ? "product still uses" : "products still use"} this category. Move them to another category first.`,
      };
    }

    await prisma.itemsCategory.delete({
      where: { id },
    });

    revalidatePath("/settings");
    return { status: "success", message: "Category deleted" };
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return { status: "error", message: error.message };
    }
    console.error("Failed to delete category:", error);
    return {
      status: "error",
      message: "The category couldn't be deleted. Try again.",
    };
  }
}

export async function addExchangeRate(rate: number): Promise<ActionState> {
  const currency = "SLSH";

  if (!rate || rate <= RATE_FLOOR) {
    return {
      status: "error",
      message: `The rate has to be more than ${format_count(RATE_FLOOR)}.`,
    };
  }

  try {
    await requireAdmin();

    const existingExchangeRate = await prisma.exchangeRate.findUnique({
      where: { currency },
    });

    if (existingExchangeRate) {
      await prisma.exchangeRate.update({
        where: { currency },
        data: {
          rate,
          updated_at: new Date(),
        },
      });

      revalidatePath("/settings");
      return {
        status: "success",
        message: "Rate saved",
      };
    }

    await prisma.exchangeRate.create({
      data: {
        currency: currency,
        rate,
      },
    });

    revalidatePath("/settings");
    return {
      status: "success",
      message: "Rate saved",
    };
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return { status: "error", message: error.message };
    }
    console.error("Failed to add exchange rate:", error);
    return {
      status: "error",
      message: "The rate couldn't be saved. Try again.",
    };
  }
}
