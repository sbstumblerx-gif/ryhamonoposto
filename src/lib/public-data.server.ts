import { createClient } from "@supabase/supabase-js";

// Tables that are intentionally public (anon-readable via RLS). Private and
// authenticated-only tables (profiles, predictions, poll_votes, fan_point_events,
// follows, circuit_contracts, official_entity_posts…) are never listed.
export const PUBLIC_TABLES = [
  "teams", "drivers", "races", "race_sessions", "race_extra_sessions", "seasons",
  "news", "highlights", "media_items", "stats_pages", "graphs",
  "comments", "polls", "poll_options", "prediction_sessions", "cards",
] as const;
export type PublicTable = (typeof PUBLIC_TABLES)[number];

function env(name: string) {
  return (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.[name]?.trim();
}

function createAnonFetch(apiKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) new Headers(init.headers).forEach((v, k) => headers.set(k, v));
    if ((apiKey.startsWith("sb_publishable_") || apiKey.startsWith("sb_secret_")) && headers.get("Authorization") === `Bearer ${apiKey}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", apiKey);
    return fetch(input, { ...init, headers });
  };
}

export function createPublicDataClient() {
  const url = env("SUPABASE_URL") ?? import.meta.env.VITE_SUPABASE_URL;
  const key = env("SUPABASE_PUBLISHABLE_KEY") ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  // Anonymous client: RLS decides what is visible, so only public rows are returned.
  const sb = createClient(url, key, {
    global: { fetch: createAnonFetch(key) },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return sb;
}

export async function readPublicTable(table: PublicTable, limit = 200, offset = 0) {
  const sb = createPublicDataClient();
  const { data, error } = await sb.from(table).select("*").range(offset, offset + limit - 1);
  if (error) throw new Error(`Could not read ${table}`);
  return data ?? [];
}
