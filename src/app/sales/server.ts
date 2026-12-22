"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, AuthError } from "@/lib/auth-guard";
import { RuleError } from "@/lib/sale-rules";
import { return_stock } from "@/lib/stock";

export async function delete_sale(
  sale_id: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin();

    await prisma.$transaction(async (tx) => {
      // Lock the sale first. Recording a repayment updates this same row, so
      // a payment can't land between the check below and the delete.
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "sales" WHERE id = ${sale_id} FOR UPDATE`;
      if (locked.length === 0) {
        throw new RuleError("This sale was already voided.");
      }

      const repaymentsCount = await tx.repayment.count({
        where: { sale_id },
      });
      if (repaymentsCount > 0) {
        throw new RuleError(
          "Payments were recorded after this sale, so it can't be voided.",
        );
      }

      const items = await tx.saleItem.findMany({
        where: { sale_id },
        select: { product_id: true, quantity: true },
      });
      for (const item of items) {
        await return_stock(tx, item.product_id, item.quantity);
      }

      await tx.sale.delete({
        where: { id: sale_id },
      });
    });

    // Voiding changes the sales list, a customer's balance, the day's figures
    // and the stock of everything that was on the sale.
    revalidatePath("/sales");
    revalidatePath("/customers", "layout");
    revalidatePath("/dashboard");
    revalidatePath("/inventory", "layout");
    revalidatePath("/terminal");
    return { success: true };
  } catch (error: unknown) {
    if (error instanceof AuthError || error instanceof RuleError) {
      return { success: false, error: error.message };
    }
    console.error("Failed to delete sale:", error);
    return {
      success: false,
      error: "The sale couldn't be voided. Check the connection and try again.",
    };
  }
}
