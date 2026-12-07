import type { Metadata } from "next";
import { Suspense } from "react";
import { Invitation } from "@/components/Invitation";
import { getEvents, getMember, getMyReplies } from "@/lib/dal";
import { formatDate, todayInTokyo } from "@/lib/format";

export const metadata: Metadata = { title: "Events" };

const pastLabel = { accepted: "You attended", declined: "You declined", awaiting: "No reply" };

export default function EventsPage() {
  return (
    <div className="mx-auto max-w-[40rem]">
      <h1 className="font-display text-4xl md:text-5xl">Events</h1>
      <p className="mt-4 max-w-[52ch] text-moss">
        Reply to each invitation below. You can change your reply until the
        date shown on the card.
      </p>
      <Suspense fallback={<p className="mt-14 text-moss">Loading invitations</p>}>
        <EventList />
      </Suspense>
    </div>
  );
}

async function EventList() {
  const [member, events, replies] = await Promise.all([getMember(), getEvents(), getMyReplies()]);
  const host = member.role === "owner";
  const today = todayInTokyo();
  const upcoming = events.filter((e) => e.date >= today);
  const past = events.filter((e) => e.date < today).reverse();

  return (
    <>
      <div className="mt-14 space-y-20">
        {upcoming.length === 0 && (
          <p>No events are planned yet. New invitations will appear here.</p>
        )}
        {upcoming.map((e) => (
          <Invitation
            key={e.id}
            event={e}
            reply={replies[e.id] ?? "awaiting"}
            closed={e.replyBy < today}
            host={host}
          />
        ))}
      </div>

      {past.length > 0 && (
        <section className="mt-24" aria-labelledby="past-heading">
          <h2 id="past-heading" className="font-display text-2xl">
            Past events
          </h2>
          <ul className="mt-4 divide-y divide-rule border-y border-rule">
            {past.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4"
              >
                <span>
                  {e.title}
                  <span className="ml-3 text-sm text-moss">{formatDate(e.date)}</span>
                </span>
                <span className="text-sm text-moss">
                  {host ? "You hosted" : pastLabel[replies[e.id] ?? "awaiting"]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
