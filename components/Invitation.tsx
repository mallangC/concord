"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setReply } from "@/app/(club)/actions";
import { formatDate } from "@/lib/format";
import type { ClubEvent, Reply } from "@/lib/types";
import { Button } from "./Field";

type Props = {
  event: ClubEvent;
  reply: Reply;
  /** Past the reply date, in Tokyo time. */
  closed: boolean;
  compact?: boolean;
};

/** An event set as a printed invitation, with the reply beneath it. */
export function Invitation({ event, reply, closed, compact = false }: Props) {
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
        <p className="mt-6 text-lg">
          {formatDate(event.date, { weekday: "long" })}
          <br />
          {event.time}
        </p>
        <p className="mt-4">
          {event.place}
          <br />
          {event.city}
        </p>
        {!compact && event.note && (
          <p className="mx-auto mt-6 max-w-[36ch] italic text-moss">
            {event.note}
          </p>
        )}
        <p className="mt-6 text-sm text-moss">
          Dress: {event.dress}
          <br />
          Please reply by {formatDate(event.replyBy, { year: undefined })}
        </p>
      </div>

      <div
        className="mt-5 flex min-h-11 flex-wrap items-center justify-center gap-x-5 gap-y-3 text-center"
        aria-live="polite"
      >
        {asking ? (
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
