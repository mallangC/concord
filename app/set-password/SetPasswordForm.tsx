"use client";

import { useState, useTransition } from "react";
import { Button, Field } from "@/components/Field";
import { setPassword } from "./actions";

export function SetPasswordForm() {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function onSubmit(form: FormData) {
    const password = String(form.get("password"));
    if (password !== String(form.get("confirm"))) {
      setError("The two passwords don't match.");
      return;
    }
    setError("");
    startTransition(async () => {
      const result = await setPassword(password);
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <form action={onSubmit}>
      <h1 className="text-center font-display text-3xl">Choose a password</h1>
      <p className="mt-3 text-center text-moss">
        You&apos;ll use it with your email to sign in. At least 10 characters.
      </p>
      <Field
        className="mt-8"
        id="password"
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        minLength={10}
        required
      />
      <Field
        className="mt-6"
        id="confirm"
        name="confirm"
        label="Type it again"
        type="password"
        autoComplete="new-password"
        minLength={10}
        required
      />
      {error && (
        <p role="alert" className="mt-4 text-sm text-oxblood">
          {error}
        </p>
      )}
      <Button type="submit" className="mt-10 w-full" disabled={pending}>
        Save password and continue
      </Button>
    </form>
  );
}
