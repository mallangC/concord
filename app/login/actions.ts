"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

/** A path on this site only: "/events#id", never "//elsewhere" or a full address. */
const safeNext = (next?: string) =>
  next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : null;

export async function signIn(email: string, password: string, next?: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "user_banned") {
      return { ok: false, error: "Your access has been suspended. Please contact the secretary." };
    }
    return { ok: false, error: "That email and password don't match a member account. Check both and try again." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("access")
    .eq("id", data.user.id)
    .single();

  if (profile?.access === "suspended") {
    await supabase.auth.signOut();
    return { ok: false, error: "Your access has been suspended. Please contact the secretary." };
  }

  redirect(profile?.access === "invited" ? "/set-password" : (safeNext(next) ?? "/members"));
}

export async function requestReset(email: string): Promise<ActionResult> {
  const supabase = await createClient();
  // The email template builds the link; see supabase/email-templates/recovery.html.
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  // Supabase answers the same way for unknown addresses, so showing real
  // errors (rate limits, mail delivery) never reveals who is a member.
  if (error) {
    console.error("resetPasswordForEmail failed", error.status, error.code, error.message);
    return {
      ok: false,
      error: error.status === 429
        ? "A reset email was sent recently. Wait a minute, then try again."
        : "The reset email couldn't be sent. Try again in a few minutes, or contact the secretary.",
    };
  }
  return { ok: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
