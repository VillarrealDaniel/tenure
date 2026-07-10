-- Tenure — initial schema
--
-- Run this once in the Supabase SQL editor (or via `supabase db push` if using
-- the CLI) against a fresh project. There is no other database state in v1 —
-- everything the app needs (session history, growth-panel stats, the daily
-- usage cap) is derived from this single table.

create table if not exists public.sessions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,

  -- Kept as an explicit allowlist rather than a Postgres enum type so adding a
  -- category later is a one-line migration instead of an enum-alter dance.
  category          text not null check (category in (
                      'strategy', 'priorities', 'relationships', 'process', 'reflection'
                    )),

  -- 2000-char ceiling is a defense-in-depth backstop — the frontend textarea
  -- caps input at 600 chars, but this guards against any direct API call that
  -- bypasses the UI.
  situation         text not null check (char_length(situation) between 1 and 2000),

  -- The four structured fields returned by the coaching model. All required —
  -- the backend only ever inserts a row after a successful, fully-populated
  -- Anthropic response (see backend/src/lib/anthropic.ts).
  opener            text not null,
  framing           text not null,
  next_action       text not null,
  manager_question  text not null,

  created_at        timestamptz not null default now()
);

-- Serves two hot paths: "this user's sessions today" (the daily cap check)
-- and "this user's last 5 sessions" (history passed to the coaching prompt).
create index if not exists sessions_user_created_idx
  on public.sessions (user_id, created_at desc);

alter table public.sessions enable row level security;

-- A user may only ever see or create their own rows. Deliberately no update
-- or delete policy: sessions are an immutable coaching history, never edited
-- or removed by the app.
create policy "select_own_sessions"
  on public.sessions for select
  using (auth.uid() = user_id);

create policy "insert_own_sessions"
  on public.sessions for insert
  with check (auth.uid() = user_id);
