"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/dal";
import { eventEmail, noticeEmail, sendToMembers, type SendResult } from "@/lib/email";
import { formatTime } from "@/lib/format";
import { mapHref } from "@/lib/links";
import { SITE_TEXT, type SiteTextKey } from "@/lib/site";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { CITIES, type ActionResult, type City, type Reply, type Role } from "@/lib/types";

const text = (f: FormData, key: string) => String(f.get(key) ?? "").trim();
const isWebAddress = (s: string) => {
  try {
    return ["http:", "https:"].includes(new URL(s).protocol);
  } catch {
    return false;
  }
};
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

// ---------------------------------------------------------------- members

export async function inviteMember(form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  const city = text(form, "city") as City;
  if (!name || !email.includes("@") || !CITIES.includes(city)) {
    return { ok: false, error: "Enter a full name, an email address and a city." };
  }

  // The email template builds the link; see supabase/email-templates/invite.html.
  const { error } = await createAdminClient().auth.admin.inviteUserByEmail(email, {
    data: { full_name: name, city },
  });
  if (error) {
    return {
      ok: false,
      error: error.code === "email_exists"
        ? `${email} already has an account.`
        : "The invitation couldn't be sent. Check the address and try again.",
    };
  }
  refresh();
  return { ok: true, message: `Invitation sent to ${name}.` };
}

/** Reads the member an action is aimed at. */
async function getTarget(memberId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("full_name, email, role")
    .eq("id", memberId)
    .single<{ full_name: string; email: string; role: Role }>();
  return data ? { name: data.full_name || data.email, role: data.role } : null;
}

const notFound: ActionResult = { ok: false, error: "That member couldn't be found. Refresh the page and try again." };

export async function setAccess(memberId: string, access: "active" | "suspended"): Promise<ActionResult> {
  const me = await requireAdmin();
  if (memberId === me.id) return { ok: false, error: "You can't suspend your own access." };

  // Checked before the ban, which bypasses the database rules.
  const target = await getTarget(memberId);
  if (!target) return notFound;
  if (target.role === "owner") return { ok: false, error: "The owner's access can't be changed." };
  if (target.role === "admin" && me.role !== "owner") {
    return { ok: false, error: "Only the owner can suspend or restore an admin." };
  }

  const admin = createAdminClient();
  // Banning stops sign-in and ends existing sessions at their next refresh.
  const { error: banError } = await admin.auth.admin.updateUserById(memberId, {
    ban_duration: access === "suspended" ? "876000h" : "none",
  });
  if (banError) return { ok: false, error: "Access couldn't be changed. Try again." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ access })
    .eq("id", memberId)
    .select("full_name")
    .single();
  if (error) return { ok: false, error: "Access couldn't be changed. Try again." };

  refresh();
  return {
    ok: true,
    message: access === "suspended" ? `Access suspended for ${data.full_name}.` : `Access restored for ${data.full_name}.`,
  };
}

export async function setRole(memberId: string, role: "member" | "admin"): Promise<ActionResult> {
  const me = await requireAdmin();
  if (me.role !== "owner") return { ok: false, error: "Only the owner can make or remove admins." };
  if (memberId === me.id) return { ok: false, error: "The owner's role can't be changed here." };
  const target = await getTarget(memberId);
  if (!target) return notFound;
  if (target.role === "owner") return { ok: false, error: "The owner's role can't be changed here." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", memberId)
    .select("full_name")
    .single();
  if (error) return { ok: false, error: "The role couldn't be changed. Try again." };
  refresh();
  return {
    ok: true,
    message: role === "admin" ? `${data.full_name} is now an admin.` : `${data.full_name} is no longer an admin.`,
  };
}

/** Saves the private note on a member; an empty note removes it. Seen only by the owner and admins. */
export async function saveMemberNote(memberId: string, body: string): Promise<ActionResult> {
  const me = await requireAdmin();
  const note = body.trim();
  if (note.length > 2000) return { ok: false, error: "Keep the note under 2,000 characters." };
  const target = await getTarget(memberId);
  if (!target) return notFound;

  const supabase = await createClient();
  const { error } = note
    ? await supabase
        .from("member_notes")
        .upsert({ member_id: memberId, body: note, updated_at: new Date().toISOString(), updated_by: me.id })
    : await supabase.from("member_notes").delete().eq("member_id", memberId);
  if (error) {
    console.error("saveMemberNote", error);
    if (error.code === "PGRST205" || error.code === "42P01") {
      return { ok: false, error: "Notes aren't set up in the database yet (the member_notes table is missing)." };
    }
    return { ok: false, error: "The note couldn't be saved. Try again." };
  }
  refresh();
  return { ok: true, message: note ? `Note on ${target.name} saved.` : `Note on ${target.name} removed.` };
}

/**
 * Deletes a member's account. Their profile and replies go with it
 * (on delete cascade). Admins must be made members first.
 */
export async function removeMember(memberId: string): Promise<ActionResult> {
  const me = await requireAdmin();
  if (memberId === me.id) return { ok: false, error: "You can't remove your own account." };

  const target = await getTarget(memberId);
  if (!target) return notFound;
  if (target.role !== "member") {
    return { ok: false, error: `${target.name} is an admin. The owner must remove their admin role first.` };
  }

  const { error } = await createAdminClient().auth.admin.deleteUser(memberId);
  if (error) return { ok: false, error: "The member couldn't be removed. Try again." };

  refresh();
  return { ok: true, message: `${target.name} has been removed from the club.` };
}

export async function sendResetLink(email: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) return { ok: false, error: "The reset link couldn't be sent. Try again in a few minutes." };
  return { ok: true, message: `Password reset link sent to ${email}.` };
}

// ---------------------------------------------------------------- events

/** Reads and checks the event form; the row to save, or what is wrong with it. */
function readEvent(form: FormData) {
  const mapUrl = text(form, "mapUrl");
  const row = {
    kind: text(form, "kind") === "occasion" ? "occasion" : "gathering",
    title: text(form, "title"),
    event_date: text(form, "date"),
    time_label: formatTime(text(form, "time")) ?? "",
    place: text(form, "place"),
    city: text(form, "city"),
    dress: text(form, "dress"),
    reply_by: text(form, "replyBy"),
    note: text(form, "note") || null,
    map_url: mapUrl || null,
  };
  let error = "";
  if (mapUrl && !isWebAddress(mapUrl)) error = "The map link must be a web address starting with https://.";
  else if (!row.time_label) error = "Choose a start time for the event.";
  else if (!row.title || !row.place || !row.city || !row.dress) error = "Fill in every field except the note.";
  else if (!isDate(row.event_date)) error = "Choose a date for the event.";
  else if (!isDate(row.reply_by)) error = "Choose the date replies close.";
  else if (row.reply_by > row.event_date) error = "The reply date must be on or before the event date.";
  return { row, error };
}

export async function createEvent(form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const { row, error: invalid } = readEvent(form);
  if (invalid) return { ok: false, error: invalid };

  const supabase = await createClient();
  const { data, error } = await supabase.from("events").insert(row).select("id").single();
  if (error || !data) return { ok: false, error: "The event couldn't be added. Try again." };
  refresh();

  const added = `${row.title} added. Members can reply from the Events page.`;
  // Only when asked, and only here: editing an event never sends it again.
  if (form.get("notify") !== "on") return { ok: true, message: added };

  const event = {
    id: data.id,
    kind: row.kind as "gathering" | "occasion",
    title: row.title,
    date: row.event_date,
    time: row.time_label,
    place: row.place,
    city: row.city,
    dress: row.dress,
    replyBy: row.reply_by,
    note: row.note,
    mapUrl: row.map_url,
  };
  const sent = await sendToMembers(await recipients(), eventEmail(event, mapHref(event)));
  return { ok: true, message: `${added} ${sentNote(sent, "invitation")}` };
}

/** Active members (the owner and admins included): those who can sign in and read it. */
async function recipients() {
  const supabase = await createClient();
  // "*" so this still works before the secretary_email column exists.
  const { data } = await supabase.from("profiles").select("*").eq("access", "active");
  // The club's own mailboxes (admin@ and its aliases) never receive the member emails.
  return (data ?? [])
    .filter((p) => p.email && !p.email.toLowerCase().endsWith("@concordclub.jp"))
    .map((p) => ({ email: p.email, name: p.full_name, cc: p.secretary_email || undefined }));
}

function sentNote(sent: SendResult, what: string) {
  if (!sent.ok) return `The ${what} email wasn't sent: ${sent.error}`;
  return sent.sent === 1 ? `The ${what} was emailed to 1 member.` : `The ${what} was emailed to ${sent.sent} members.`;
}

export async function updateEvent(id: string, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const { row, error: invalid } = readEvent(form);
  if (invalid) return { ok: false, error: invalid };

  const supabase = await createClient();
  const { error } = await supabase.from("events").update(row).eq("id", id);
  if (error) return { ok: false, error: "The event couldn't be saved. Try again." };
  refresh();
  return { ok: true, message: `${row.title} updated. Members' replies are kept.` };
}

export async function removeEvent(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  // Replies go with the event (on delete cascade).
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) return { ok: false, error: "The event couldn't be removed. Try again." };
  refresh();
  return { ok: true, message: "Event removed, with its replies." };
}

export async function setMemberReply(eventId: string, memberId: string, reply: Reply): Promise<ActionResult> {
  await requireAdmin();
  if ((await getTarget(memberId))?.role === "owner") {
    return { ok: false, error: "The owner hosts every event and doesn't reply." };
  }
  const supabase = await createClient();
  const { error } =
    reply === "awaiting"
      ? await supabase.from("rsvps").delete().eq("event_id", eventId).eq("member_id", memberId)
      : await supabase.from("rsvps").upsert({ event_id: eventId, member_id: memberId, reply });
  if (error) return { ok: false, error: "The reply couldn't be saved. Try again." };
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------- notices

export async function postNotice(form: FormData): Promise<ActionResult> {
  const me = await requireAdmin();
  const title = text(form, "title");
  const body = text(form, "body");
  if (!title || !body) return { ok: false, error: "A notice needs a title and some text." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notices")
    .insert({ title, body, created_by: me.id })
    .select("id, published_on")
    .single();
  if (error || !data) return { ok: false, error: "The notice couldn't be posted. Try again." };
  refresh();

  const posted = "Notice posted. Members see it on their Notices page.";
  // Only when asked, and only here: editing a notice never sends it again.
  if (form.get("notify") !== "on") return { ok: true, message: posted };
  const notice = { id: data.id, date: data.published_on, title, body };
  const sent = await sendToMembers(await recipients(), noticeEmail(notice));
  return { ok: true, message: `${posted} ${sentNote(sent, "notice")}` };
}

export async function updateNotice(id: string, form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const title = text(form, "title");
  const body = text(form, "body");
  if (!title || !body) return { ok: false, error: "A notice needs a title and some text." };

  const supabase = await createClient();
  const { error } = await supabase.from("notices").update({ title, body }).eq("id", id);
  if (error) return { ok: false, error: "The notice couldn't be saved. Try again." };
  refresh();
  return { ok: true, message: "Notice updated." };
}

export async function removeNotice(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("notices").delete().eq("id", id);
  if (error) return { ok: false, error: "The notice couldn't be removed. Try again." };
  refresh();
  return { ok: true, message: "Notice removed." };
}

// ---------------------------------------------------------------- site text

/** Changes a piece of site text, such as the home page introduction. Empty restores the original. */
export async function saveSiteText(key: SiteTextKey, value: string): Promise<ActionResult> {
  const me = await requireAdmin();
  const spec = SITE_TEXT[key];
  if (!spec) return { ok: false, error: "That text can't be changed here." };
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length > spec.max) return { ok: false, error: `Keep it under ${spec.max} characters.` };

  const supabase = await createClient();
  const { error } = text
    ? await supabase
        .from("site_settings")
        .upsert({ key, value: text, updated_at: new Date().toISOString(), updated_by: me.id })
    : await supabase.from("site_settings").delete().eq("key", key);
  if (error) {
    console.error("saveSiteText", error);
    if (error.code === "PGRST205" || error.code === "42P01") {
      return { ok: false, error: "Site text isn't set up in the database yet (the site_settings table is missing)." };
    }
    return { ok: false, error: "The text couldn't be saved. Try again." };
  }
  refresh();
  return { ok: true, message: text ? "Saved. The home page shows the new wording now." : "The original wording is back on the home page." };
}
