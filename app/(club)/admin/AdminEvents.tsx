"use client";

import { useState } from "react";
import { Button, Field } from "@/components/Field";
import { DatePicker, TimePicker } from "@/components/Pickers";
import { formatDate } from "@/lib/format";
import { CITIES, type ClubEvent, type Member, type Reply } from "@/lib/types";
import { createEvent, setMemberReply } from "./actions";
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
  const [date, setDate] = useState("");
  const [time, setTime] = useState("19:00");
  const [replyBy, setReplyBy] = useState("");

  function startAdding() {
    setDate("");
    setTime("19:00");
    setReplyBy("");
    setAdding(true);
  }

  function changeDate(next: string) {
    setDate(next);
    // Replies must close on or before the event.
    if (replyBy && replyBy > next) setReplyBy("");
  }

  return (
    <section aria-labelledby="events-heading">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="events-heading" className="font-display text-3xl">
          Events and replies
        </h2>
        {!adding && <Button onClick={startAdding}>Add an event</Button>}
      </div>

      {adding && (
        <form
          action={(form) => run(() => createEvent(form), () => setAdding(false))}
          className="engraved mt-6 grid gap-6 px-6 py-8 sm:grid-cols-2 sm:px-8"
        >
          <Field id="ev-title" name="title" label="Title" required placeholder="February dinner" />
          <div>
            <label htmlFor="ev-kind" className="block text-sm text-moss">Type</label>
            <select id="ev-kind" name="kind" className={selectClass}>
              <option value="gathering">Monthly dinner</option>
              <option value="occasion">Quarterly occasion</option>
            </select>
          </div>
          <DatePicker
            id="ev-date"
            name="date"
            label="Date"
            value={date}
            onChange={changeDate}
            today={today}
            min={today}
          />
          <TimePicker id="ev-time" name="time" label="Time" value={time} onChange={setTime} />
          <Field id="ev-place" name="place" label="Place" required />
          <div>
            <Field
              id="ev-map"
              name="mapUrl"
              label="Map link (optional)"
              type="url"
              inputMode="url"
              placeholder="https://maps.app.goo.gl/…"
              aria-describedby="ev-map-hint"
            />
            <p id="ev-map-hint" className="mt-2 text-sm text-moss">
              Members get a Google Maps search for the place and city. Paste a link only if that
              search finds the wrong spot.
            </p>
          </div>
          <Field id="ev-city" name="city" label="City" required defaultValue="Tokyo" list="ev-cities" />
          <datalist id="ev-cities">
            {[...CITIES, "Kyoto"].map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <Field id="ev-dress" name="dress" label="Dress" required defaultValue="Lounge suit" />
          <DatePicker
            id="ev-reply"
            name="replyBy"
            label="Reply by"
            value={replyBy}
            onChange={setReplyBy}
            today={today}
            min={today}
            max={date || undefined}
          />
          <Field
            id="ev-note"
            name="note"
            label="Note on the invitation (optional)"
            className="sm:col-span-2"
            placeholder="Partners are welcome."
          />
          <div className="flex flex-wrap gap-4 sm:col-span-2">
            <Button type="submit" disabled={pending}>Add event</Button>
            <Button type="button" variant="quiet" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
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
                  <table className="mb-6 w-full text-left text-[0.95rem]">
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
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
