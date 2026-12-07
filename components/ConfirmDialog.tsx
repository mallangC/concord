"use client";

import { useEffect, useRef } from "react";
import { Button } from "./Field";

export type ConfirmRequest = {
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
};

/** A modal confirmation set as an engraved card, in place of window.confirm(). */
export function ConfirmDialog({
  request,
  onClose,
}: {
  request: ConfirmRequest | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (request && !dialog.open) dialog.showModal();
    if (!request && dialog.open) dialog.close();
  }, [request]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself.
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="confirm-title"
      className="engraved m-auto w-[min(28rem,calc(100vw-2rem))] p-0 text-ink backdrop:bg-green-deep/70"
    >
      {request && (
        <div className="px-8 py-10 text-center">
          <h2 id="confirm-title" className="font-display text-2xl text-green">
            {request.title}
          </h2>
          <p className="mt-4 whitespace-pre-line text-moss">{request.body}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Button variant="quiet" onClick={onClose} autoFocus>
              Cancel
            </Button>
            <Button
              variant={request.danger ? "danger" : "solid"}
              onClick={() => {
                request.onConfirm();
                onClose();
              }}
            >
              {request.confirmLabel}
            </Button>
          </div>
        </div>
      )}
    </dialog>
  );
}
