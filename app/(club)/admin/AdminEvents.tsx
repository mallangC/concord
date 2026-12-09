"use client";

import { useState } from "react";
import { ConfirmDialog, type ConfirmRequest } from "@/components/ConfirmDialog";
import { Button, Field, NotifyCheckbox } from "@/components/Field";
import { DatePicker, TimePicker } from "@/components/Pickers";
import { formatDate, parseTimeLabel } from "@/lib/format";
import { type ClubEvent, type Member, type Reply } from "@/lib/types";
import { createEvent, removeEvent, setMemberReply, updateEvent } from "./actions";
import { Status, useAction } from "./useAction";

const replyLabel: Record<Reply, string> = {
  accepted: "Accepted",
  declined: "Declined",
  awaiting: "No reply yet",
};

type Props = {
  events: ClubEvent[];
  members: Member[];
  replies: Record<string, Record<string, Reply>>;
  today: string;
};

const selectClass = "mt-1 w-full border-0 border-b border-rule bg-transparent py-2";

export function AdminEvents({ events, members, replies, today }: Props) {
  const { pending, status, run } = useAction();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<ConfirmRequest | null>(null);

  return (
    <section aria-labelledby="events-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="events-heading" className="font-display text-3xl">
          Events and replies
        </h2>
        {!adding && (
          <Button
            onClick={() => {
              setEditingId(null);
              setAdding(true);
            }}
          >
            Add an event
          </Button>
        )}
      </div>

      {adding && (
        <EventForm
          idPrefix="ev-new"
          today={today}
          canNotify
          submitLabel="Add event"
          pending={pending}
          onSubmit={(form) => run(() => createEvent(form), () => setAdding(false))}
          onCancel={() => setAdding(false)}
        />
      )}

      <Status status={status} />

      {events.length === 0 ? (
        <p className="mt-2 border-y border-rule py-6">No events yet. Add the next dinner to invite members.</p>
      ) : (
        <ul className="mt-2 border-t border-ink/40">
          {events.map((ev) => {
            const r = replies[ev.id] ?? {};
            const count = (x: Reply) =>
              members.filter((m) => (r[m.id] ?? "awaiting") === x).length;
            if (editingId === ev.id) {
              return (
                <li key={ev.id} className="border-b border-rule pb-6">
                  <EventForm
                    idPrefix={`ev-${ev.id}`}
                    event={ev}
                    today={today}
                    submitLabel="Save changes"
                    pending={pending}
                    onSubmit={(form) => run(() => updateEvent(ev.id, form), () => setEditingId(null))}
                    onCancel={() => setEditingId(null)}
                  />
                </li>
              );
            }
            return (
              <li key={ev.id} className="border-b border-rule">
                <details className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-5 [&::-webkit-details-marker]:hidden">
                    <span>
                      <span className="font-display text-xl">{ev.title}</span>
                      <span className="ml-3 text-sm text-moss">
                        {formatDate(ev.date)}
                        {ev.date < today && ", held"}
                      </span>
                    </span>
                    <span className="text-sm text-moss">
                      {count("accepted")} accepted, {count("declined")} declined,{" "}
                      {count("awaiting")} awaiting
                      <span
                        className="ml-4 inline-block text-brass transition-transform group-open:rotate-45"
                        aria-hidden="true"
                      >
                        +
                      </span>
                    </span>
                  </summary>
                  <table className="mb-6 w-full text-left text-[1.1rem]">
                    <caption className="sr-only">Replies to {ev.title}</caption>
                    <tbody>
                      {members.map((m) => {
                        const value = r[m.id] ?? "awaiting";
                        return (
                          <tr key={m.id} className="border-t border-rule/60">
                            <td className="py-2 pr-4">{m.name}</td>
                            <td className="py-2 text-right">
                              <label className="sr-only" htmlFor={`${ev.id}-${m.id}`}>
                                Reply for {m.name}
                              </label>
                              <select
                                id={`${ev.id}-${m.id}`}
                                value={value}
                                disabled={pending}
                                onChange={(e) =>
                                  run(() => setMemberReply(ev.id, m.id, e.target.value as Reply))
                                }
                                className={`bg-transparent text-right ${
                                  value === "declined" ? "text-oxblood" : value === "accepted" ? "text-green" : "text-moss"
                                }`}
                              >
                                {(Object.keys(replyLabel) as Reply[]).map((k) => (
                                  <option key={k} value={k}>
                                    {replyLabel[k]}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div className="mb-6 flex flex-wrap gap-6 border-t border-rule/60 pt-4">
                    <button
                      type="button"
                      disabled={pending}
                      className="text-sm text-green hover:text-ink disabled:opacity-50"
                      onClick={() => {
                        setAdding(false);
                        setEditingId(ev.id);
                      }}
                    >
                      Edit event
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      className="text-sm text-oxblood hover:text-ink disabled:opacity-50"
                      onClick={() =>
                        setConfirming({
                          title: "Remove this event?",
                          body: `"${ev.title}" will disappear from the Events page, and every member's reply to it will be deleted. This can't be undone.`,
                          confirmLabel: "Remove event",
                          danger: true,
                          onConfirm: () => run(() => removeEvent(ev.id)),
                        })
                      }
                    >
                      Remove event
                    </button>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog request={confirming} onClose={() => setConfirming(null)} />
    </section>
  );
}

/** The event form, blank for a new event or filled in for an edit. */
function EventForm({
  idPrefix,
  event,
  today,
  canNotify = false,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  idPrefix: string;
  event?: ClubEvent;
  today: string;
  /** Only a new event may be emailed; edits never are. */
  canNotify?: boolean;
  submitLabel: string;
  pending: boolean;
  onSubmit: (form: FormData) => void;
  onCancel: () => void;
}) {
  const [date, setDate] = useState(event?.date ?? "");
  const [time, setTime] = useState((event && parseTimeLabel(event.time)) ?? "19:00");
  const [replyBy, setReplyBy] = useState(event?.replyBy ?? "");
  const id = (field: string) => `${idPrefix}-${field}`;

  // New events start from today; an edit may keep dates already in the past.
  const earliest = (...dates: (string | undefined)[]) =>
    dates.filter((d): d is string => Boolean(d)).sort()[0];
  const minDate = event ? earliest(today, event.date) : today;
  const minReply = event ? earliest(today, event.replyBy) : today;

  function changeDate(next: string) {
    setDate(next);
    // Replies must close on or before the event.
    if (replyBy && replyBy > next) setReplyBy("");
  }

  return (
    <form action={onSubmit} className="engraved mt-6 grid gap-6 px-6 py-8 sm:grid-cols-2 sm:px-8">
      <Field
        id={id("title")}
        name="title"
        label="Title"
        required
        placeholder="February dinner"
        defaultValue={event?.title}
      />
      <div>
        <label htmlFor={id("kind")} className="block text-sm text-moss">
          Type
        </label>
        <select id={id("kind")} name="kind" defaultValue={event?.kind} className={selectClass}>
          <option value="gathering">Monthly dinner</option>
          <option value="occasion">Quarterly occasion</option>
        </select>
      </div>
      <DatePicker
        id={id("date")}
        name="date"
        label="Date"
        value={date}
        onChange={changeDate}
        today={today}
        min={minDate}
      />
      <TimePicker id={id("time")} name="time" label="Time" value={time} onChange={setTime} />
      <Field id={id("place")} name="place" label="Place" required defaultValue={event?.place} />
      <Field
        id={id("city")}
        name="city"
        label="City"
        required
        defaultValue={event?.city ?? "Tokyo"}
      />
      <div className="sm:col-span-2">
        <Field
          id={id("map")}
          name="mapUrl"
          label="Map link (optional)"
          type="url"
          inputMode="url"
          placeholder="https://maps.app.goo.gl/…"
          defaultValue={event?.mapUrl ?? ""}
          aria-describedby={id("map-hint")}
        />
        <p id={id("map-hint")} className="mt-2 text-sm text-moss">
          Members get a Google Maps search for the place and city. Paste a link only if that search
          finds the wrong spot.
        </p>
      </div>
      <Field
        id={id("dress")}
        name="dress"
        label="Dress"
        required
        defaultValue={event?.dress ?? "Lounge suit"}
      />
      <DatePicker
        id={id("reply")}
        name="replyBy"
        label="Reply by"
        value={replyBy}
        onChange={setReplyBy}
        today={today}
        min={minReply}
        max={date || undefined}
      />
      <Field
        id={id("note")}
        name="note"
        label="Note on the invitation (optional)"
        className="sm:col-span-2"
        placeholder="Partners are welcome."
        defaultValue={event?.note ?? ""}
      />
      {canNotify && (
        <div className="border-t border-rule pt-5 sm:col-span-2">
          <NotifyCheckbox id={id("notify")} label="Email this invitation to members" />
        </div>
      )}
      <div className="flex flex-wrap gap-4 sm:col-span-2">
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
