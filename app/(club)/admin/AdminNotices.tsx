"use client";

import { useState } from "react";
import { ConfirmDialog, type ConfirmRequest } from "@/components/ConfirmDialog";
import { Button, Field } from "@/components/Field";
import { formatDate } from "@/lib/format";
import type { Notice } from "@/lib/types";
import { postNotice, removeNotice } from "./actions";
import { Status, useAction } from "./useAction";

export function AdminNotices({ notices }: { notices: Notice[] }) {
  const { pending, status, run } = useAction();
  const [writing, setWriting] = useState(false);
  const [confirming, setConfirming] = useState<ConfirmRequest | null>(null);

  return (
    <section aria-labelledby="notices-admin-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="notices-admin-heading" className="font-display text-3xl">
          Notices
        </h2>
        {!writing && <Button onClick={() => setWriting(true)}>Post a notice</Button>}
      </div>

      {writing && (
        <form
          action={(form) => run(() => postNotice(form), () => setWriting(false))}
          className="engraved mt-6 grid gap-6 px-6 py-8 sm:px-8"
        >
          <Field id="no-title" name="title" label="Title" required />
          <div>
            <label htmlFor="no-body" className="block text-sm text-moss">
              Text
            </label>
            <textarea
              id="no-body"
              name="body"
              required
              rows={4}
              className="mt-1 w-full resize-y border-0 border-b border-rule bg-transparent py-2 outline-none focus:border-brass"
            />
          </div>
          <div className="flex flex-wrap gap-4">
            <Button type="submit" disabled={pending}>Post notice</Button>
            <Button type="button" variant="quiet" onClick={() => setWriting(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <Status status={status} />

      {notices.length === 0 ? (
        <p className="mt-2 border-y border-rule py-6">No notices posted yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-rule border-y border-ink/40">
          {notices.map((n) => (
            <li key={n.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
              <span>
                {n.title}
                <span className="ml-3 text-sm text-moss">{formatDate(n.date)}</span>
              </span>
              <button
                disabled={pending}
                className="text-sm text-oxblood hover:text-ink disabled:opacity-50"
                onClick={() =>
                  setConfirming({
                    title: "Remove this notice?",
                    body: `"${n.title}" will no longer appear on members' Notices page.`,
                    confirmLabel: "Remove notice",
                    danger: true,
                    onConfirm: () => run(() => removeNotice(n.id)),
                  })
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog request={confirming} onClose={() => setConfirming(null)} />
    </section>
  );
}
