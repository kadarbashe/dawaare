"use server";

import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { APIError } from "better-auth/api";

type State = {
  error?: string | null;
  success?: boolean;
};

export async function loginAction(
  prevState: State | null,
  formData: FormData,
): Promise<State> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  try {
    await auth.api.signInEmail({
      body: { email, password },
    });
  } catch (error) {
    if (error instanceof APIError) {
      return { error: explain(error) };
    }
    console.error("Sign-in failed:", error);
    return { error: "Could not sign in. Check the connection and try again." };
  }

  // Redirect on success
  redirect("/dashboard");
}

function explain(error: APIError) {
  switch (error.body?.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don't match. Check both and try again.";
    case "EMAIL_NOT_VERIFIED":
      return "This email isn't confirmed yet. Open the link in the email we sent you, then sign in.";
    default:
      return error.message;
  }
}
