import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY must be set (see backend/.env.example)');
}

// A bare client, used only to validate incoming JWTs (see middleware/requireAuth.ts).
// It has no user context attached, so it cannot read or write any `sessions` rows —
// RLS blocks anonymous access entirely, by design.
export const anonSupabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Deliberate design choice: rather than using a service-role key that bypasses
// Row Level Security, every DB-touching request builds a client scoped to the
// caller's own JWT. PostgREST then evaluates RLS as that user (auth.uid() =
// the JWT's `sub` claim), so the backend runs through the exact same
// enforcement path as the frontend — there is no second, harder-to-audit
// privileged code path where a missing `.eq('user_id', ...)` filter could leak
// another user's rows. If a future feature needs cross-user access (an admin
// export, a cron job with no logged-in user), introduce a separate,
// narrowly-scoped service-role client for that one code path — don't swap
// this one out wholesale.
export function supabaseForUser(accessToken: string): SupabaseClient {
  return createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
    auth: {
      // This client is short-lived (one request) and never manages a session itself.
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
