"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setReply } from "@/app/(club)/actions";
import { formatDate } from "@/lib/format";
import type { ClubEvent, Reply } from "@/lib/types";
import { Button } from "./Field";
import { Monogram } from "./Monogram";

type Props = {
  event: ClubEvent;
  reply: Reply;
  /** Past the reply date, in Tokyo time. */
  closed: boolean;
  compact?: boolean;
  /** The owner hosts every event, so they are not asked to reply. */
  host?: boolean;
};

/** An event set as a printed invitation, with the reply beneath it. */
export function Invitation({ event, reply, closed, compact = false, host = false }: Props) {
  const [shown, setShown] = useOptimistic(reply);
  const [pending, startTransition] = useTransition();
  const [changing, setChanging] = useState(false);
  const [error, setError] = useState("");
  const asking = !closed && (shown === "awaiting" || changing);

  function answer(next: "accepted" | "declined") {
    setError("");
    setChanging(false);
    startTransition(async () => {
      setShown(next);
      const result = await setReply(event.id, next);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <article id={event.id} className="scroll-mt-8">
      <div
        className={`engraved text-center ${
          compact ? "px-6 py-10" : "px-6 py-12 sm:px-14 sm:py-16"
        }`}
      >
        {/* The club's mark heads the card, as on printed invitation stock. */}
        <Monogram
          size={compact ? 48 : 64}
          className={`mx-auto text-brass ${compact ? "mb-6" : "mb-8"}`}
        />
        <p className="italic text-moss">
          {event.kind === "occasion"
            ? "The committee requests the pleasure of your company for a"
            : "The pleasure of your company is requested at the"}
        </p>
        <h3
          className={`mt-3 font-display text-green ${
            compact ? "text-3xl" : "text-4xl sm:text-5xl"
          }`}
        >
          {event.title}
        </h3>
        <Flourish />
        <p className="text-lg">
          {formatDate(event.date, { weekday: "long" })}
          <br />
          {event.time}
          <span className="text-moss">, {event.city} time</span>
        </p>
        <p className="mt-4">
          {event.place}
          <br />
          {event.city}
        </p>
        {mapHref(event) && (
          <a
            href={mapHref(event)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block border-b border-brass pb-0.5 text-sm text-moss transition-colors hover:text-ink"
          >
            View map<span className="sr-only"> of {event.place} (opens in a new tab)</span>
          </a>
        )}
        {!compact && event.note && (
          <p className="mx-auto mt-6 max-w-[36ch] italic text-moss">
            {event.note}
          </p>
        )}
        {/* Dress and reply date sit in the lower corners, as on engraved cards. */}
        <div
          className={`mt-10 border-t border-rule pt-5 text-sm text-moss ${
            compact ? "space-y-1" : "flex flex-col gap-1 sm:flex-row sm:justify-between sm:text-left"
          }`}
        >
          <p>Dress: {event.dress}</p>
          <p className={compact ? "" : "sm:text-right"}>
            R.s.v.p. by {formatDate(event.replyBy, { year: undefined })}
          </p>
        </div>
      </div>

      <div
        className="mt-5 flex min-h-11 flex-wrap items-center justify-center gap-x-5 gap-y-3 text-center"
        aria-live="polite"
      >
        {host ? (
          <p className="italic text-moss">You are hosting this event, so no reply is needed.</p>
        ) : asking ? (
          <>
            <Button disabled={pending} onClick={() => answer("accepted")}>
              Accept with pleasure
            </Button>
            <Button variant="quiet" disabled={pending} onClick={() => answer("declined")}>
              Regretfully decline
            </Button>
            {changing && (
              <button
                className="text-sm text-moss hover:text-ink"
                onClick={() => setChanging(false)}
              >
                Keep my reply
              </button>
            )}
          </>
        ) : (
          <>
            <p>
              {shown === "accepted" && "You have accepted with pleasure."}
              {shown === "declined" && (
                <span className="text-oxblood">You have regretfully declined.</span>
              )}
              {shown === "awaiting" && "Replies have closed."}
            </p>
            {!closed && (
              <button
                className="border-b border-brass pb-0.5 text-sm disabled:opacity-50"
                disabled={pending}
                onClick={() => setChanging(true)}
              >
                Change reply
              </button>
            )}
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-center text-sm text-oxblood">
          {error}
        </p>
      )}
    </article>
  );
}

/** The admin's own map link, or a Google Maps search for the place and city. */
function mapHref(event: ClubEvent) {
  if (event.mapUrl) return event.mapUrl;
  const query = [event.place, event.city].filter(Boolean).join(", ");
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : undefined;
}

/** A brass rule broken by a small lozenge, between the title and the details. */
function Flourish() {
  return (
    <div aria-hidden="true" className="mx-auto my-7 flex w-40 items-center gap-3 text-brass">
      <span className="h-px flex-1 bg-current opacity-70" />
      <span className="h-1.5 w-1.5 rotate-45 bg-current" />
      <span className="h-px flex-1 bg-current opacity-70" />
    </div>
  );
}
