"use client";

import { useEffect, useRef, useState } from "react";
import { ConfirmDialog, type ConfirmRequest } from "@/components/ConfirmDialog";
import { Button, Field, NotifyCheckbox } from "@/components/Field";
import { RichText } from "@/components/RichText";
import { formatDate } from "@/lib/format";
import type { Notice } from "@/lib/types";
import { postNotice, removeNotice, updateNotice } from "./actions";
import { Status, useAction } from "./useAction";

export function AdminNotices({ notices }: { notices: Notice[] }) {
  const { pending, status, run } = useAction();
  const [writing, setWriting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<ConfirmRequest | null>(null);

  return (
    <section aria-labelledby="notices-admin-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="notices-admin-heading" className="font-display text-3xl">
          Notices
        </h2>
        {!writing && (
          <Button
            onClick={() => {
              setEditingId(null);
              setWriting(true);
            }}
          >
            Post a notice
          </Button>
        )}
      </div>

      {writing && (
        <NoticeForm
          idPrefix="no-new"
          canNotify
          submitLabel="Post notice"
          pending={pending}
          onSubmit={(form) => run(() => postNotice(form), () => setWriting(false))}
          onCancel={() => setWriting(false)}
        />
      )}

      <Status status={status} />

      {notices.length === 0 ? (
        <p className="mt-2 border-y border-rule py-6">No notices posted yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-rule border-y border-ink/40">
          {notices.map((n) =>
            editingId === n.id ? (
              <li key={n.id} className="py-4">
                <NoticeForm
                  idPrefix={`no-${n.id}`}
                  notice={n}
                  submitLabel="Save changes"
                  pending={pending}
                  onSubmit={(form) => run(() => updateNotice(n.id, form), () => setEditingId(null))}
                  onCancel={() => setEditingId(null)}
                />
              </li>
            ) : (
              <li key={n.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
                <div className="min-w-0 flex-1">
                  {n.title}
                  <span className="ml-3 text-sm text-moss">{formatDate(n.date)}</span>
                  <p className="mt-1 line-clamp-3 max-w-[60ch] whitespace-pre-wrap break-words text-sm text-moss">
                    <RichText text={n.body} />
                  </p>
                </div>
                <div className="flex gap-5">
                  <button
                    disabled={pending}
                    className="text-sm text-green hover:text-ink disabled:opacity-50"
                    onClick={() => {
                      setWriting(false);
                      setEditingId(n.id);
                    }}
                  >
                    Edit<span className="sr-only"> {n.title}</span>
                  </button>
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
                    Remove<span className="sr-only"> {n.title}</span>
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      <ConfirmDialog request={confirming} onClose={() => setConfirming(null)} />
    </section>
  );
}

/** The notice form, blank for a new notice or filled in for an edit. */
function NoticeForm({
  idPrefix,
  notice,
  canNotify = false,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  idPrefix: string;
  notice?: Notice;
  /** Only a new notice may be emailed; edits never are. */
  canNotify?: boolean;
  submitLabel: string;
  pending: boolean;
  onSubmit: (form: FormData) => void;
  onCancel: () => void;
}) {
  const [body, setBody] = useState(notice?.body ?? "");
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  // Where the cursor last was in the text, so a link lands there even after focus moves away.
  // Until the text is clicked, links go at the end.
  const caret = useRef({ start: body.length, end: body.length });
  const id = (field: string) => `${idPrefix}-${field}`;

  function rememberCaret() {
    const el = bodyRef.current;
    if (el && document.activeElement === el) {
      caret.current = { start: el.selectionStart, end: el.selectionEnd };
    }
  }

  return (
    <form action={onSubmit} className="engraved mt-6 grid gap-6 px-6 py-8 sm:px-8">
      <Field id={id("title")} name="title" label="Title" required defaultValue={notice?.title} />
      <div>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <label htmlFor={id("body")} className="block text-sm text-moss">
            Text
          </label>
          <LinkInserter idPrefix={idPrefix} textarea={bodyRef} caret={caret} onInsert={setBody} />
        </div>
        <textarea
          ref={bodyRef}
          id={id("body")}
          name="body"
          required
          rows={8}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            rememberCaret();
          }}
          onSelect={rememberCaret}
          onKeyUp={rememberCaret}
          onPointerUp={rememberCaret}
          aria-describedby={id("hint")}
          className="mt-1 w-full resize-y border-0 border-b border-rule bg-transparent py-2 leading-relaxed outline-none focus:border-brass"
        />
        <p id={id("hint")} className="mt-2 text-sm text-moss">
          Line breaks appear exactly as written. To link words, select them and choose Add a link;
          a pasted web address becomes a link on its own.
        </p>
        {/\]\(https?:\/\/|https?:\/\//.test(body) && (
          <div className="mt-5 border-l-2 border-brass/60 pl-4">
            <p className="text-xs uppercase tracking-[0.14em] text-moss">As members will see it</p>
            <p className="mt-2 max-w-[60ch] whitespace-pre-wrap break-words">
              <RichText text={body} />
            </p>
          </div>
        )}
      </div>
      {canNotify && (
        <div className="border-t border-rule pt-5">
          <NotifyCheckbox id={id("notify")} label="Email this notice to members" />
        </div>
      )}
      <div className="flex flex-wrap gap-4">
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
        <Button type="button" variant="quiet" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** "Add a link": asks for the words and the address, then writes [words](address) into the text. */
function LinkInserter({
  idPrefix,
  textarea,
  caret,
  onInsert,
}: {
  idPrefix: string;
  textarea: React.RefObject<HTMLTextAreaElement | null>;
  caret: React.RefObject<{ start: number; end: number }>;
  onInsert: (body: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const id = (field: string) => `${idPrefix}-link-${field}`;

  useEffect(() => {
    if (open) document.getElementById(`${idPrefix}-link-label`)?.focus();
  }, [open, idPrefix]);

  function start() {
    const el = textarea.current;
    const { start, end } = caret.current;
    // Selected words become the link's words.
    setLabel(el ? el.value.slice(start, end).replace(/[\[\]\n]/g, " ").trim() : "");
    setAddress("");
    setError("");
    setOpen(true);
  }

  function close() {
    setOpen(false);
    textarea.current?.focus();
  }

  function insert() {
    let url = address.trim();
    if (/^www\./i.test(url)) url = `https://${url}`;
    let valid = false;
    try {
      valid = ["http:", "https:"].includes(new URL(url).protocol);
    } catch {}
    if (!valid) {
      setError("Enter a web address, such as https://maps.app.goo.gl/…");
      return;
    }
    const words = label.replace(/[\[\]\n]/g, " ").trim();
    const el = textarea.current;
    const value = el?.value ?? "";
    // Read now, not when the box opened: the cursor may have been moved since.
    const { start, end } = caret.current;
    // Keep a space between the link and any words it lands against.
    const before = start > 0 && !/\s/.test(value[start - 1]) ? " " : "";
    const after = end < value.length && /[^\s.,;:!?)]/.test(value[end]) ? " " : "";
    const snippet = before + (words ? `[${words}](${url})` : url) + after;
    onInsert(value.slice(0, start) + snippet + value.slice(end));
    setOpen(false);
    // Put the cursor just after the new link once React has written the text.
    const next = start + snippet.length;
    caret.current = { start: next, end: next };
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(next, next);
    });
  }

  function onKeyDown(e: React.KeyboardEvent) {
    // Enter would otherwise submit the notice.
    if (e.key === "Enter") {
      e.preventDefault();
      insert();
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault() /* keep the text selection */}
        onClick={() => (open ? close() : start())}
        aria-expanded={open}
        aria-controls={open ? id("panel") : undefined}
        className="flex items-center gap-1.5 border-b border-brass pb-0.5 text-sm text-green hover:text-ink"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5 text-brass">
          <path
            d="M6.5 9.5l3-3M7 4.5l1-1a2.5 2.5 0 013.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 014.5 9l1-1"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
        Add a link
      </button>
      {open && (
        <div
          id={id("panel")}
          role="group"
          aria-label="Add a link"
          onKeyDown={onKeyDown}
          className="absolute right-0 top-full z-30 mt-2 grid w-[22rem] max-w-[calc(100vw-4rem)] gap-4 border border-brass/60 bg-paper px-5 pb-5 pt-4 shadow-[0_14px_34px_-14px_rgba(21,42,34,0.5)]"
        >
          <Field
            id={id("label")}
            label="Words to show"
            placeholder="Gangnam Park"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <Field
            id={id("address")}
            label="Web address"
            type="url"
            inputMode="url"
            placeholder="https://maps.app.goo.gl/…"
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              setError("");
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? id("error") : undefined}
          />
          {error && (
            <p id={id("error")} role="alert" className="-mt-2 text-sm text-oxblood">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <Button type="button" onClick={insert} className="!px-4 !py-1.5 text-sm">
              Insert link
            </Button>
            <Button type="button" variant="quiet" onClick={close} className="!px-4 !py-1.5 text-sm">
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
