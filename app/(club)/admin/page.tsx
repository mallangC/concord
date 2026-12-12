import type { Metadata } from "next";
import { Suspense } from "react";
import { getAllMembers, getAllReplies, getEvents, getMemberNotes, getNotices, requireAdmin } from "@/lib/dal";
import { todayInTokyo } from "@/lib/format";
import { getSiteText } from "@/lib/site";
import { AdminSiteText } from "./AdminSiteText";
import { AdminEvents } from "./AdminEvents";
import { AdminMembers } from "./AdminMembers";
import { AdminNotices } from "./AdminNotices";

export const metadata: Metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <>
      <h1 className="font-display text-4xl md:text-5xl">Admin</h1>
      <p className="mt-4 max-w-[56ch] text-moss">
        Manage who can sign in, plan events, keep track of replies and post
        notices to members.
      </p>
      <Suspense fallback={<p className="mt-14 text-moss">Loading members and events</p>}>
        <AdminSections />
      </Suspense>
    </>
  );
}

async function AdminSections() {
  const me = await requireAdmin();
  const [members, notes, events, replies, notices, tagline] = await Promise.all([
    getAllMembers(),
    getMemberNotes(),
    getEvents(),
    getAllReplies(),
    getNotices(50),
    getSiteText("tagline"),
  ]);
  return (
    <div className="mt-14 space-y-24">
      <AdminMembers members={members} notes={notes} me={me} />
      <AdminEvents
        events={[...events].reverse()}
        members={members.filter((m) => m.access !== "invited" && m.role !== "owner")}
        replies={replies}
        today={todayInTokyo()}
      />
      <AdminNotices notices={notices} />
      <AdminSiteText tagline={tagline} />
    </div>
  );
}
