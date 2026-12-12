import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Invitation } from "@/components/Invitation";
import { getEvents, getMember, getMyReplies, getNotices } from "@/lib/dal";
import { RichText } from "@/components/RichText";
import { formatDate, todayInTokyo } from "@/lib/format";

export const metadata: Metadata = { title: "Notices" };

export default function MembersPage() {
  return (
    <Suspense fallback={<h1 className="font-display text-4xl text-moss md:text-5xl">Welcome back</h1>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const [member, events, replies, notices] = await Promise.all([
    getMember(),
    getEvents(),
    getMyReplies(),
    getNotices(),
  ]);
  const today = todayInTokyo();
  const next = events.find((e) => e.date >= today);
  const firstName = member.details.givenName || member.name.split(" ")[0];

  return (
    <>
      <h1 className="font-display text-4xl md:text-5xl">
        Welcome back, {firstName}
      </h1>

      <div className="mt-12 grid gap-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
        <section aria-labelledby="next-heading">
          <h2 id="next-heading" className="mb-5 text-moss">
            Next at the club
          </h2>
          {next ? (
            <>
              <Invitation
                event={next}
                reply={replies[next.id] ?? "awaiting"}
                closed={next.replyBy < today}
                host={member.role === "owner"}
                compact
              />
              <p className="mt-8 text-center">
                <Link href="/events" className="border-b border-brass pb-0.5">
                  See all events
                </Link>
              </p>
            </>
          ) : (
            <p className="max-w-[40ch]">
              Nothing is planned yet. The committee will post the next dinner
              here as soon as the date is set.
            </p>
          )}
        </section>

        <section aria-labelledby="notices-heading">
          <h2 id="notices-heading" className="mb-5 text-moss">
            Notices from the committee
          </h2>
          {notices.length > 0 ? (
            <ol className="divide-y divide-rule border-y border-rule">
              {notices.map((n) => (
                <li key={n.id} id={`notice-${n.id}`} className="scroll-mt-8 py-8">
                  <time dateTime={n.date} className="text-sm text-moss">
                    {formatDate(n.date)}
                  </time>
                  <h3 className="mt-1 font-display text-2xl">{n.title}</h3>
                  <p className="mt-3 max-w-[60ch] whitespace-pre-wrap break-words">
                    <RichText text={n.body} />
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="border-y border-rule py-8">No notices yet.</p>
          )}
        </section>
      </div>
    </>
  );
}
