import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";
import { isAdmin, type ClubEvent, type Member, type MemberNote, type Notice, type Reply } from "./types";

type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  city: Member["city"];
  role: Member["role"];
  access: Member["access"];
  secretary_email?: string | null;
  // Optional: absent until the member_details migration has run.
  family_name?: string | null;
  given_name?: string | null;
  country?: string | null;
  phone?: string | null;
  company?: string | null;
  job_title?: string | null;
  details_completed_at?: string | null;
};

type EventRow = {
  id: string;
  kind: ClubEvent["kind"];
  title: string;
  event_date: string;
  time_label: string;
  place: string;
  city: string;
  dress: string;
  reply_by: string;
  note: string | null;
  map_url: string | null;
};

const toMember = (p: ProfileRow): Member => ({
  id: p.id,
  name: p.full_name || p.email,
  email: p.email,
  city: p.city,
  role: p.role,
  access: p.access,
  secretaryEmail: p.secretary_email ?? null,
  details: {
    familyName: p.family_name ?? "",
    givenName: p.given_name ?? "",
    country: p.country ?? "",
    phone: p.phone ?? "",
    company: p.company ?? "",
    jobTitle: p.job_title ?? "",
  },
  detailsComplete:
    p.details_completed_at !== null || // set, or the column doesn't exist yet (undefined)
    p.email.toLowerCase().endsWith("@concordclub.jp"), // the club's own accounts
});

const toEvent = (e: EventRow): ClubEvent => ({
  id: e.id,
  kind: e.kind,
  title: e.title,
  date: e.event_date,
  time: e.time_label,
  place: e.place,
  city: e.city,
  dress: e.dress,
  replyBy: e.reply_by,
  note: e.note,
  mapUrl: e.map_url ?? null,
});

/**
 * The signed-in member, or a redirect. Read once per request.
 * Doesn't ask for details: only for the pages where they are filled in.
 */
export const getSignedInMember = cache(async (): Promise<Member> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", uid)
    .single<ProfileRow>();

  if (!profile) redirect("/login?error=no-access");
  if (profile.access === "invited") redirect("/set-password");
  if (profile.access === "suspended") redirect("/login?error=suspended");
  return toMember(profile);
});

/** The signed-in member with their details filled in; otherwise off to fill them in. */
export const getMember = cache(async (): Promise<Member> => {
  const member = await getSignedInMember();
  if (!member.detailsComplete) redirect("/welcome");
  return member;
});

export async function requireAdmin() {
  const member = await getMember();
  if (!isAdmin(member.role)) redirect("/members");
  return member;
}

export async function getEvents(): Promise<ClubEvent[]> {
  await getMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("event_date", { ascending: true })
    .returns<EventRow[]>();
  if (error) throw error;
  return data.map(toEvent);
}

export async function getNotices(limit = 10): Promise<Notice[]> {
  await getMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notices")
    .select("id, title, body, published_on")
    .order("published_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data.map((n) => ({ id: n.id, title: n.title, body: n.body, date: n.published_on }));
}

/** The signed-in member's replies, keyed by event id. */
export async function getMyReplies(): Promise<Record<string, Reply>> {
  const member = await getMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rsvps")
    .select("event_id, reply")
    .eq("member_id", member.id);
  if (error) throw error;
  return Object.fromEntries(data.map((r) => [r.event_id, r.reply as Reply]));
}

export async function getAllMembers(): Promise<Member[]> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: true })
    .returns<ProfileRow[]>();
  if (error) throw error;
  return data.map(toMember);
}

/** The owner's and admins' private notes, keyed by member id. */
export async function getMemberNotes(): Promise<Record<string, MemberNote>> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("member_notes")
    .select("member_id, body, updated_at, updated_by");
  if (error) {
    // Before the member_notes migration has run, the admin page still works, just without notes.
    if (error.code === "42P01" || error.code === "PGRST205") return {};
    throw error;
  }
  return Object.fromEntries(
    data.map((n) => [n.member_id, { body: n.body, updatedAt: n.updated_at, updatedBy: n.updated_by }]),
  );
}

/** Every reply, keyed by event id then member id. */
export async function getAllReplies(): Promise<Record<string, Record<string, Reply>>> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("rsvps").select("event_id, member_id, reply");
  if (error) throw error;
  const out: Record<string, Record<string, Reply>> = {};
  for (const r of data) {
    (out[r.event_id] ??= {})[r.member_id] = r.reply as Reply;
  }
  return out;
}
