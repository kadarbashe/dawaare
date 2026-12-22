"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { requireSession, AuthError } from "@/lib/auth-guard";
import type { Customer } from "@/utils/types";
import {
  is_payment_method,
  round_money,
  RuleError,
  status_after_repayment,
} from "@/lib/sale-rules";

interface ActionResult {
  success: boolean;
  error?: string;
}

interface CreateCustomerResult extends ActionResult {
  /** The saved customer, so the terminal can put them on the sale at once. */
  customer?: Customer;
}

// Balances show on the customer pages, the sales list and the dashboard, so
// every change to them clears all three.
function refresh_balances() {
  revalidatePath("/customers", "layout");
  revalidatePath("/sales");
  revalidatePath("/dashboard");
}

export async function createCustomer(
  _prev: CreateCustomerResult | null,
  formData: FormData,
): Promise<CreateCustomerResult> {
  const name = formData.get("name") as string;
  const phone = formData.get("phone") as string;
  const email = formData.get("email") as string | null;
  const address = formData.get("address") as string | null;
  const notes = formData.get("notes") as string | null;

  if (!name || !phone) {
    return {
      success: false,
      error: "Enter a name and a phone number.",
    };
  }

  try {
    await requireSession();

    // Check if phone already exists since it's unique
    const existing = await prisma.customer.findUnique({
      where: { phone },
    });

    if (existing) {
      return {
        success: false,
        error: "A customer with this phone number already exists.",
      };
    }

    const customer = await prisma.customer.create({
      data: {
        name,
        phone,
        email: email || null,
        address: address || null,
        notes: notes || null,
      },
    });

    revalidatePath("/customers", "layout");
    return { success: true, customer };
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: false, error: error.message };
    }
    console.error("Failed to create customer:", error);

    return {
      success: false,
      error: "The customer couldn't be saved. Check the connection and try again.",
    };
  }
}

export async function repayDebt(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const saleId = formData.get("saleId") as string;
  const paymentAmountStr = formData.get("paymentAmount") as string;
  const paymentMethod = formData.get("paymentMethod") as string;

  if (!saleId || !paymentAmountStr || !paymentMethod) {
    return { success: false, error: "Enter an amount and choose how it was paid." };
  }

  const paymentAmount = round_money(Number(paymentAmountStr));

  if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
    return { success: false, error: "Enter an amount above zero." };
  }

  if (!is_payment_method(paymentMethod)) {
    return { success: false, error: "Choose Zaad, eDahab or cash." };
  }

  try {
    await requireSession();

    await prisma.$transaction(async (tx) => {
      // The balance check is part of the update, so two people recording a
      // payment on the same debt at once can't both get through.
      const { count } = await tx.sale.updateMany({
        where: { id: saleId, remaining: { gte: paymentAmount - 0.005 } },
        data: {
          remaining: { decrement: paymentAmount },
          amount_paid: { increment: paymentAmount },
        },
      });

      if (count === 0) {
        const exists = await tx.sale.findUnique({
          where: { id: saleId },
          select: { id: true },
        });
        throw new RuleError(
          exists
            ? "That is more than what is left to pay."
            : "This sale isn't here any more. It may have been voided.",
        );
      }

      // Clean up float drift and set the status from the new balance.
      const sale = await tx.sale.findUniqueOrThrow({
        where: { id: saleId },
        select: { remaining: true, amount_paid: true },
      });
      const remaining = Math.max(0, round_money(sale.remaining));

      await tx.sale.update({
        where: { id: saleId },
        data: {
          remaining,
          amount_paid: round_money(sale.amount_paid),
          status: status_after_repayment(remaining),
        },
      });

      await tx.repayment.create({
        data: {
          sale_id: saleId,
          repaid_amount: paymentAmount,
          payment_method: paymentMethod,
        },
      });
    });

    refresh_balances();

    return { success: true };
  } catch (error) {
    if (error instanceof AuthError || error instanceof RuleError) {
      return { success: false, error: error.message };
    }
    console.error("Failed to process payment:", error);

    return {
      success: false,
      error: "The payment couldn't be saved. Check the connection and try again.",
    };
  }
}
