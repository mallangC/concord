"use client";

import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Field } from "@/components/Field";
import { requestReset, signIn } from "./actions";

type Mode = "sign-in" | "reset" | "reset-sent";

const linkErrors: Record<string, string> = {
  "link-expired": "That link has expired or was already used. Sign in, or ask for a new reset link below.",
  suspended: "Your access has been suspended. Please contact the secretary.",
  "no-access": "This account isn't set up as a member. Please contact the secretary.",
};

export function LoginForm() {
  const params = useSearchParams();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [error, setError] = useState(linkErrors[params.get("error") ?? ""] ?? "");
  const [pending, startTransition] = useTransition();

  function onSignIn(form: FormData) {
    setError("");
    startTransition(async () => {
      // Where an emailed link was heading, with its #fragment (which never reaches the server).
      const next = params.get("next");
      const result = await signIn(
        String(form.get("email")),
        String(form.get("password")),
        next ? next + window.location.hash : undefined,
      );
      if (result && !result.ok) setError(result.error);
    });
  }

  function onReset() {
    setError("");
    startTransition(async () => {
      const result = await requestReset(email);
      if (result.ok) setMode("reset-sent");
      else setError(result.error);
    });
  }

  if (mode === "reset-sent") {
    return (
      <div className="text-center" aria-live="polite">
        <h1 className="font-display text-3xl">Check your email</h1>
        <p className="mt-4 text-moss">
          If {email || "that address"} belongs to a member, a link to set a new
          password is on its way. It works for one hour.
        </p>
        <button className="mt-8 border-b border-brass pb-0.5" onClick={() => setMode("sign-in")}>
          Back to sign in
        </button>
      </div>
    );
  }

  if (mode === "reset") {
    return (
      <form action={onReset}>
        <h1 className="text-center font-display text-3xl">Reset password</h1>
        <p className="mt-3 text-center text-moss">
          Enter the email the secretary has on file for you.
        </p>
        <Field
          className="mt-8"
          id="reset-email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {error && (
          <p role="alert" className="mt-4 text-sm text-oxblood">
            {error}
          </p>
        )}
        <Button type="submit" className="mt-8 w-full" disabled={pending}>
          Send reset link
        </Button>
        <button
          type="button"
          className="mt-6 block w-full text-center text-sm text-moss hover:text-ink"
          onClick={() => {
            setError("");
            setMode("sign-in");
          }}
        >
          Back to sign in
        </button>
      </form>
    );
  }

  return (
    <form action={onSignIn}>
      <h1 className="text-center font-display text-3xl">Member sign in</h1>
      <Field
        className="mt-10"
        id="email"
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Field
        className="mt-6"
        id="password"
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        aria-describedby={error ? "login-error" : undefined}
      />
      {error && (
        <p id="login-error" role="alert" className="mt-4 text-sm text-oxblood">
          {error}
        </p>
      )}
      <Button type="submit" className="mt-10 w-full" disabled={pending}>
        {pending ? "Signing in" : "Sign in"}
      </Button>
      <button
        type="button"
        className="mt-6 block w-full text-center text-sm text-moss hover:text-ink"
        onClick={() => {
          setError("");
          setMode("reset");
        }}
      >
        Forgotten your password?
      </button>
    </form>
  );
}
