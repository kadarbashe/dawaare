"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { loginAction } from "./actions";

export default function LoginForm() {
  const [show_password, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>();
  const [pending, startTransition] = useTransition();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form_data = new FormData(event.currentTarget);

    startTransition(async () => {
      // Redirects on success, so anything that comes back is an error.
      const result = await loginAction(null, form_data);
      setError(result?.error);
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <FormError>{error}</FormError>

      <Field label="Email" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          spellCheck={false}
          autoFocus
          required
          className="h-11"
        />
      </Field>

      <Field label="Password" htmlFor="password">
        <Input
          id="password"
          name="password"
          type={show_password ? "text" : "password"}
          autoComplete="current-password"
          required
          boxClassName="h-11 pr-1.5"
          trail={
            <Button
              variant="ghost"
              size="icon-sm"
              type="button"
              onClick={() => setShowPassword(!show_password)}
              aria-label={show_password ? "Hide password" : "Show password"}
              aria-pressed={show_password}
            >
              {show_password ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            </Button>
          }
        />
      </Field>

      <Button type="submit" size="xl" pending={pending} className="mt-2">
        Sign in
      </Button>
    </form>
  );
}
