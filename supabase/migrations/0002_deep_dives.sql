-- Tenure — migration 0002: related topics + topic deep-dives
--
-- Run this in the Supabase SQL editor AFTER 0001_init.sql. Safe to run on a
-- project that already has sessions data — it only adds a column and a table,
-- it never modifies or deletes existing rows.

-- Each coaching response now also suggests 2-4 short related-topic titles
-- (generated in the same AI call as the coaching itself). Stored with the
-- session so replaying a past session from the sidebar shows the same topics
-- it originally offered. Old rows default to an empty list.
alter table public.sessions
  add column if not exists related_topics jsonb not null default '[]'::jsonb;

-- A "deep dive" is the four-card expansion (Tenure's Take / what to do /
-- try this / reflection) a user gets by tapping one of those related topics.
-- Persisted for two reasons: (1) it's what the per-day usage cap counts —
-- deep dives are real AI calls with real cost, so they're bounded just like
-- coaching sessions; (2) history is kept if a future version wants to let
-- users revisit past deep dives.
create table if not exists public.deep_dives (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  topic         text not null check (char_length(topic) between 1 and 200),
  tenures_take  text not null,
  what_to_do    text not null,
  try_this      text not null,
  reflection    text not null,
  created_at    timestamptz not null default now()
);

-- Same hot path as sessions: "this user's deep dives today" for the cap check.
create index if not exists deep_dives_user_created_idx
  on public.deep_dives (user_id, created_at desc);

alter table public.deep_dives enable row level security;

-- Identical ownership model to sessions: a user only ever sees or creates
-- their own rows, and rows are immutable (no update/delete policies).
create policy "select_own_deep_dives"
  on public.deep_dives for select
  using (auth.uid() = user_id);

create policy "insert_own_deep_dives"
  on public.deep_dives for insert
  with check (auth.uid() = user_id);
