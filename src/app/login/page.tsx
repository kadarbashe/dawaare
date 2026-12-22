import type { Metadata } from "next";
import { Store } from "lucide-react";
import LoginForm from "./LoginForm";
import LoginReceipt from "./LoginReceipt";

export const metadata: Metadata = {
  title: "Sign in | Dawaare",
};

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh bg-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <p className="flex items-center gap-2.5">
          <Store className="size-5 text-primary" aria-hidden />
          <span className="text-base font-semibold tracking-tight">
            Dawaare
          </span>
        </p>

        <div className="flex flex-1 items-center">
          <div className="mx-auto w-full max-w-90 py-12">
            <h1 className="text-2xl font-medium tracking-tight">Sign in</h1>
            <p className="mt-1 mb-8 text-muted-foreground">
              Use the email your admin set up for you.
            </p>
            <LoginForm />
          </div>
        </div>
      </div>

      <LoginReceipt />
    </main>
  );
}
