"use server";

import { auth } from "@/lib/auth";
import { APIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { randomBytes } from "crypto";
import { requireAdmin, AuthError } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";

type ActionState = {
  error?: string | null;
  success?: boolean;
  temporaryPassword?: string;
};

export async function addSellerAction(
  prevState: ActionState | null,
  formData: FormData,
): Promise<ActionState> {
  let firstName = formData.get("firstName") as string;
  let lastName = formData.get("lastName") as string;
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const phone = formData.get("phone") as string;

  if (!email || !firstName || !lastName || !phone) {
    return { error: "Fill in every field." };
  }

  firstName = firstName.trim().toLocaleLowerCase();
  lastName = lastName.trim().toLocaleLowerCase();
  const name = `${firstName} ${lastName}`;
  // Random per-account temporary password, shown once to the admin so it can be shared with the new staff member.
  const password = randomBytes(9).toString("base64url");

  try {
    await requireAdmin();

    // With email verification on, better-auth answers a duplicate sign-up with
    // a fake success, so the admin would be shown a password that never works.
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return { error: "Somebody already signs in with this email." };
    }

    await auth.api.signUpEmail({
      body: {
        email,
        password,
        name,
        image: "",
        // role is left out: auth.ts stops it being set here, and every new
        // account defaults to SELLER.
        number: phone,
        image_id: "",
      },
      headers: await headers(),
    });

    // The admin created this account and hands over the password in person,
    // so the seller can sign in without clicking the verification email.
    await prisma.user.update({
      where: { email },
      data: { emailVerified: true },
    });

    revalidatePath("/settings");
    return { success: true, temporaryPassword: password };
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: error.message };
    }
    if (error instanceof APIError) {
      return { error: error.message };
    }
    console.error(error);
    return { error: "The seller couldn't be added. Try again." };
  }
}
