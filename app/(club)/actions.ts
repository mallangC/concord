"use server";

import { refresh } from "next/cache";
import { getMember } from "@/lib/dal";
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
