"use client";

import { useState, useTransition } from "react";
import { setSecretaryEmail } from "@/app/(club)/actions";
import { Button } from "@/components/Field";

/** A member's secretary: copied on invitations and notices the club emails. */
export function SecretaryEmail({ current }: { current: string | null }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(current ?? "");
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);

  function save(email: string) {
    startTransition(async () => {
      const result = await setSecretaryEmail(email);
      if (result.ok) {
        setStatus({ text: result.message ?? "Saved.", error: false });
        setEditing(false);
        setValue(email.trim().toLowerCase());
      } else {
        setStatus({ text: result.error, error: true });
      }
    });
  }

  return (
    <section aria-labelledby="secretary-heading" className="mt-16 border-t border-rule pt-10">
      <h2 id="secretary-heading" className="text-moss">
        Copies for your secretary
      </h2>
      <p className="mt-2 max-w-[60ch]">
        When the committee emails an invitation or a notice, a copy can go to your secretary as well.
      </p>

      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(value);
          }}
          className="mt-6 flex max-w-xl flex-wrap items-end gap-4"
        >
          <div className="min-w-0 flex-1 basis-64">
            <label htmlFor="secretary-email" className="block text-sm text-moss">
              Secretary&apos;s email
            </label>
            <input
              id="secretary-email"
              type="email"
              autoFocus
              autoComplete="off"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
              className="mt-1 w-full border-0 border-b border-rule bg-transparent py-2 text-ink outline-none transition-colors focus:border-brass"
            />
          </div>
          <Button type="submit" disabled={pending}>
            Save
          </Button>
          <Button type="button" variant="quiet" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </form>
      ) : (
        <div className="mt-6">
          <p className={`break-all ${current ? "text-ink" : "italic text-moss"}`}>{current ?? "No copies are sent."}</p>
          <div className="mt-5 flex flex-wrap gap-4">
            <Button
              type="button"
              onClick={() => {
                setValue(current ?? "");
                setStatus(null);
                setEditing(true);
              }}
            >
              {current ? "Change address" : "Add secretary"}
            </Button>
            {current && (
              <Button type="button" variant="quiet" disabled={pending} onClick={() => save("")}>
                Stop copies
              </Button>
            )}
          </div>
        </div>
      )}

      <p className={`mt-4 min-h-6 text-sm ${status?.error ? "text-oxblood" : "text-green"}`} aria-live="polite">
        {status?.text}
      </p>
    </section>
  );
}
