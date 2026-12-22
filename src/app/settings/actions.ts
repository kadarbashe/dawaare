"use server";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { APIError } from "better-auth/api";

type State = {
  status: "success" | "error";
  message: string;
};

function read_text(form_data: FormData, name: string) {
  const value = form_data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function updateProfile(
  prevState: State | null,
  formData: FormData,
): Promise<State> {
  const firstName = read_text(formData, "firstName");
  const lastName = read_text(formData, "lastName");
  const number = read_text(formData, "number");

  if (!firstName) {
    return { status: "error", message: "Enter your first name." };
  }

  const fullName = [firstName, lastName].filter(Boolean).join(" ");

  try {
    await auth.api.updateUser({
      body: { name: fullName, number },
      headers: await headers(),
    });
    revalidatePath("/settings");
    return { status: "success", message: "Details saved" };
  } catch (error) {
    if (error instanceof APIError) {
      return { status: "error", message: error.message };
    }
    return {
      status: "error",
      message: "Your details couldn't be saved. Try again.",
    };
  }
}

/** Saves a new profile photo. Two empty strings take the photo off. */
export async function updateProfilePicture(
  image: string,
  image_id: string,
): Promise<State> {
  if (Boolean(image) !== Boolean(image_id)) {
    return { status: "error", message: "The photo couldn't be saved." };
  }

  try {
    await auth.api.updateUser({
      body: { image, image_id },
      headers: await headers(),
    });
    revalidatePath("/settings");
    return {
      status: "success",
      message: image ? "Photo saved" : "Photo removed",
    };
  } catch (error) {
    if (error instanceof APIError) {
      return { status: "error", message: error.message };
    }
    return {
      status: "error",
      message: "The photo couldn't be saved. Try again.",
    };
  }
}

export async function updatePassword(
  prevState: State | null,
  formData: FormData,
): Promise<State> {
  const currentPassword = formData.get("currentPassword") as string;
  const newPassword = formData.get("newPassword") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { status: "error", message: "Fill in all three password boxes." };
  }

  if (newPassword !== confirmPassword) {
    return { status: "error", message: "The two new passwords don't match." };
  }

  if (newPassword.length < 8) {
    return {
      status: "error",
      message: "The new password needs at least 8 characters.",
    };
  }

  try {
    // Better-auth built-in API for changing password
    await auth.api.changePassword({
      body: {
        currentPassword,
        newPassword,
        // Signs out every other device, in case one of them is the reason
        // for the change.
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });
    return { status: "success", message: "Password changed" };
  } catch (error) {
    if (error instanceof APIError) {
      return {
        status: "error",
        message:
          error.body?.code === "INVALID_PASSWORD"
            ? "The current password is wrong."
            : error.message,
      };
    }
    return {
      status: "error",
      message: "The password couldn't be changed. Try again.",
    };
  }
}
