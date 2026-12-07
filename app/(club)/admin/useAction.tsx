"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/types";

/** Runs a server action and keeps its outcome for an aria-live status line. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);

  function run(action: () => Promise<ActionResult>, onOk?: () => void) {
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        setStatus(result.message ? { text: result.message, error: false } : null);
        onOk?.();
      } else {
        setStatus({ text: result.error, error: true });
      }
    });
  }

  return { pending, status, run };
}

export function Status({ status }: { status: { text: string; error: boolean } | null }) {
  return (
    <p
      className={`mt-4 min-h-6 text-sm ${status?.error ? "text-oxblood" : "text-green"}`}
      aria-live="polite"
    >
      {status?.text}
    </p>
  );
}
