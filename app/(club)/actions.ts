"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getMember, getSignedInMember } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function setReply(
  eventId: string,
  reply: "accepted" | "declined",
): Promise<ActionResult> {
  const member = await getMember();
  if (member.role === "owner") {
    return { ok: false, error: "You are hosting this event, so no reply is needed." };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("rsvps")
    .upsert({ event_id: eventId, member_id: member.id, reply });

  if (error) {
    // RLS rejects replies after the reply date.
    return { ok: false, error: "Replies for this event have closed. Please contact the secretary." };
  }
  refresh();
  return { ok: true };
}

/** The member's own secretary, copied on club emails. Empty removes it. */
export async function setSecretaryEmail(value: string): Promise<ActionResult> {
  const member = await getMember();
  const email = value.trim().toLowerCase();
  if (email && !isEmail(email)) {
    return { ok: false, error: "That email address doesn't look right." };
  }
  if (email && email === member.email.toLowerCase()) {
    return { ok: false, error: "That's your own address. Enter your secretary's instead." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_secretary_email", { p_email: email });
  if (error) {
    console.error("setSecretaryEmail", error);
    return { ok: false, error: "The address couldn't be saved. Try again." };
  }
  refresh();
  return {
    ok: true,
    message: email ? `Club emails will be copied to ${email}.` : "Club emails will no longer be copied to your secretary.",
  };
}

const DETAIL_FIELDS = [
  ["familyName", "family name", 100],
  ["givenName", "given name", 100],
  ["country", "country", 100],
  ["phone", "phone number", 40],
  ["company", "company", 200],
  ["jobTitle", "job title", 200],
] as const;

const isEmail = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s);

/**
 * Saves the member's own details: on first sign-in (with an optional secretary, then on to
 * the club pages) and later from "My details".
 */
export async function saveMyDetails(form: FormData): Promise<ActionResult> {
  const member = await getSignedInMember();
  const first = form.get("first") === "1";
  const value = (k: string) => String(form.get(k) ?? "").replace(/\s+/g, " ").trim();

  const details = Object.fromEntries(DETAIL_FIELDS.map(([k]) => [k, value(k)])) as Record<
    (typeof DETAIL_FIELDS)[number][0],
    string
  >;
  const missing = DETAIL_FIELDS.filter(([k]) => !details[k]).map(([, label]) => label);
  if (missing.length) return { ok: false, error: `Please fill in your ${missing.join(", ")}.` };
  const tooLong = DETAIL_FIELDS.find(([k, , max]) => details[k].length > max);
  if (tooLong) return { ok: false, error: `Your ${tooLong[1]} is too long.` };
  if (!/^[+0-9 ()\-.]{6,40}$/.test(details.phone)) {
    return { ok: false, error: "Enter the phone number with digits only, and the country code if you like (+81 ...)." };
  }

  const secretary = value("secretary").toLowerCase();
  if (secretary && !isEmail(secretary)) return { ok: false, error: "The secretary's email address doesn't look right." };
  if (secretary && secretary === member.email.toLowerCase()) {
    return { ok: false, error: "That's your own address. Enter your secretary's instead, or leave it empty." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_my_details", {
    p_family_name: details.familyName,
    p_given_name: details.givenName,
    p_country: details.country,
    p_phone: details.phone,
    p_company: details.company,
    p_job_title: details.jobTitle,
  });
  if (error) {
    console.error("saveMyDetails", error);
    return { ok: false, error: "Your details couldn't be saved. Try again." };
  }
  if (first && secretary) {
    const { error: secError } = await supabase.rpc("set_secretary_email", { p_email: secretary });
    if (secError) console.error("saveMyDetails secretary", secError);
  }

  if (first) redirect("/members");
  refresh();
  return { ok: true, message: "Your details are saved." };
}
