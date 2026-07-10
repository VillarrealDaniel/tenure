import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set (see frontend/.env.example)');
}

// The anon key is safe to ship in frontend code — Row Level Security on the
// `sessions` table (see supabase/migrations/0001_init.sql) is what actually
// protects each user's data, not secrecy of this key. This client is used
// directly for auth (login/logout) and for all read queries (recent
// sessions, growth stats); only the write that also needs the Anthropic API
// key goes through the backend.
export const supabase = createClient(url, anonKey);
