import { createAdminClient } from "@/lib/supabase/server";

/**
 * Keeps the free Supabase project awake: it is paused after a week without activity.
 * Called once a day by the Worker's cron trigger (worker.ts), and harmless to call by hand.
 * It runs a real query, since a request that never reaches the database may not count.
 */
export async function GET() {
  const { error } = await createAdminClient().from("profiles").select("id").limit(1);
  if (error) {
    console.error("keepalive", error);
    return Response.json({ ok: false }, { status: 500 });
  }
  return Response.json({ ok: true, at: new Date().toISOString() });
}
