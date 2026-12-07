"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";

export async function setPassword(password: string): Promise<ActionResult> {
  if (password.length < 10) {
    return { ok: false, error: "Use at least 10 characters." };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) {
    return { ok: false, error: "This link has expired. Ask for a new one from the sign-in page." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return {
      ok: false,
      error: error.code === "same_password"
        ? "Choose a password different from your current one."
        : "Your password couldn't be saved. Try again.",
    };
  }

  // First sign-in after an invitation: the member can now use the club pages.
  const { error: activateError } = await supabase.rpc("activate_me");
  if (activateError) {
    console.error("activate_me failed", activateError);
    return {
      ok: false,
      error: "Your password was saved, but your account couldn't be activated. Please contact the secretary.",
    };
  }

  redirect("/members");
}
