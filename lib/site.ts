import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Site text the owner and admins can change from the admin page. */
export const SITE_TEXT = {
  tagline: {
    label: "Home page introduction",
    fallback: "A private society for business leaders of Tokyo, Seoul and Taipei.",
    max: 200,
  },
} as const;

export type SiteTextKey = keyof typeof SITE_TEXT;

/**
 * Reads the text without a session: the home page is public and the table is readable by anyone.
 * Falls back to the original wording if nothing is set or the database can't be reached.
 */
export async function getSiteText(key: SiteTextKey): Promise<string> {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    const { data } = await supabase.from("site_settings").select("value").eq("key", key).maybeSingle();
    return data?.value || SITE_TEXT[key].fallback;
  } catch {
    return SITE_TEXT[key].fallback;
  }
}
