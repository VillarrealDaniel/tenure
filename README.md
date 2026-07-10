# Tenure

Tenure is a situational work coach for early-career professionals and career
changers navigating a new remote role — people without the institutional
memory, peer access, or regular manager check-ins that would normally help
them figure things out. A logged-in user picks a category (Strategy,
Priorities, Relationships, Process, Reflection), describes a work situation
in their own words, and gets back structured coaching from Claude: a
one-line reframe, a block on how to think about the situation, a concrete
next action, and one question to ask their manager. Every session is saved
to the user's history, and each new coaching call is given the user's last
few sessions as context so the advice can build on what's come before.

Under each coaching response, Tenure also suggests 2–4 related topics.
Tapping one opens a "deep dive": four cards (Tenure's Take, what to do, try
this, and a reflection question) revealed one at a time. Deep dives use the
person's own coaching history as raw material when enough exists; for a
brand-new account they draw on general expertise about new-hire and
career-change challenges instead. The UI never labels which is which — that
distinction lives entirely in the prompt.

A "Growth" panel unlocks a short identity-level sentence per category once
the user has used it ("You know when to force a choice"). By design there is
no overall session counter — a small per-category count appears only once a
category has been used 5+ times, and even then as quiet supporting text, not
a headline number.

The `index.html` / `styles.css` / `script.js` files at the repo root are the
original static design prototype (hardcoded sample data, no backend). They're
kept for reference — the real app is `frontend/` + `backend/`.

## How it's structured

```
frontend/    React (Vite + TypeScript) SPA — the whole UI
backend/     Node/Express (TypeScript) — one API endpoint
supabase/    SQL migration defining the one database table
```

**Frontend** (`frontend/`) talks to Supabase directly for everything except
the coaching call: login/logout, reading recent sessions, and computing the
Growth panel stats are all plain `supabase-js` queries, protected by Postgres
Row Level Security (RLS) so a user can only ever see their own rows.

**Backend** (`backend/`) exists for exactly one reason: the Anthropic API key
has to stay server-side. It exposes two AI endpoints — `POST /api/coach`
(the main coaching call, which also generates the related-topic suggestions
in the same request) and `POST /api/deep-dive` (expands one tapped topic
into the four deep-dive cards). Both verify the caller's Supabase login,
enforce a 10-per-day cap (sessions and deep dives are capped separately,
since each is its own AI call with its own cost), fetch the user's last 5
sessions for context, call Claude, save the result, and return it. There's
also a `GET /health` endpoint for hosting-platform health checks. Everything
else is read directly by the frontend — there was no reason to duplicate
that behind the backend.

**Supabase** (`supabase/migrations/`) defines two tables — `sessions` and
`deep_dives` — each with RLS policies that restrict every row to its owner.
There's no separate "stats" or "usage" table — the Growth panel and both
daily caps are just queries against these tables.

Why the backend uses the *user's own* Supabase login (not an admin/service
key) to read and write `sessions`: it means the backend's database access is
enforced by the exact same Postgres RLS policies as the frontend's. There's
no separate, more-trusted code path where a missing filter could
accidentally leak one user's data to another. See the comment in
`backend/src/lib/supabase.ts` for more.

## Services this uses

| Service | What it's for | Where it's configured |
|---|---|---|
| [Supabase](https://supabase.com) | Postgres database + email/password auth | `SUPABASE_URL` / `SUPABASE_ANON_KEY` (both sides) |
| [Anthropic API](https://console.anthropic.com) | Generates the coaching responses (`claude-sonnet-4-6`) | `ANTHROPIC_API_KEY` (backend only) |
| Vercel | Hosts the frontend (static build) | Vercel dashboard, root dir `frontend/` |
| Railway or Render | Hosts the backend (long-running Node process) | Platform dashboard, root dir `backend/` |

There is **no public signup** — pilot users get accounts created manually in
the Supabase dashboard (Authentication → Users → Add user). Demo accounts
use fake structured addresses (`demo1@tenure-internal.com`,
`demo2@tenure-internal.com`, …) — Supabase only validates the email
*format*, so no real inbox is needed. Because there's no inbox to receive a
confirmation link, **email confirmation must be disabled** in Supabase
(Authentication → Sign In / Providers → turn off "Confirm email"), or the
accounts will never become usable. Each account starts completely blank — no
seeded sessions or growth data.

The app doesn't hardcode a fixed number of users anywhere: the daily caps
and every RLS policy are scoped per-user, so turning on Supabase's own
signup later is just adding a signup form — no backend or schema changes
needed.

## Running it locally

### 1. Set up Supabase

1. Create a free Supabase project.
2. Open the SQL editor and run each file in `supabase/migrations/` in order
   (`0001_init.sql`, then `0002_deep_dives.sql`).
3. Disable email confirmation: Authentication → Sign In / Providers → turn
   off "Confirm email".
4. Go to Authentication → Users → Add user and create the demo account(s)
   (e.g. `demo1@tenure-internal.com` + a password).
5. Grab your Project URL and anon/publishable key from Project Settings →
   API. (Newer projects call it the "publishable key" — same thing.)

### 2. Get an Anthropic API key

Create a key at [console.anthropic.com](https://console.anthropic.com).

### 3. Backend

```
cd backend
npm install
cp .env.example .env   # then fill in SUPABASE_URL, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY
npm run dev
```

Runs on `http://localhost:3001` by default. `GET /health` should return
`{"status":"ok"}` once it's up.

### 4. Frontend

```
cd frontend
npm install
cp .env.example .env.local   # then fill in VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
npm run dev
```

Runs on `http://localhost:5173` by default (`VITE_BACKEND_URL` in
`.env.local` should point at the backend above). Open it, log in with one of
the accounts you created in Supabase, and you should see the coaching UI.

### 5. Try it end-to-end

Pick a category, describe a situation (20+ characters), submit, and you
should get a real Claude-generated response within a few seconds. It'll show
up in the sidebar and the Growth panel immediately after, since both read
straight from Supabase. Under the response, tap one of the suggested topics
to open a deep dive and confirm the four cards load.

## Deploying

- **Frontend → Vercel**: import the repo, set root directory to `frontend`,
  framework preset "Vite", and set the three `VITE_*` env vars in the Vercel
  dashboard (pointing `VITE_BACKEND_URL` at the deployed backend).
- **Backend → Railway or Render**: root directory `backend`, build command
  `npm install && npm run build`, start command `npm start`. Set the env vars
  from `backend/.env.example` in the platform dashboard, with `ALLOWED_ORIGIN`
  set to the deployed frontend's URL (CORS is locked to this single origin —
  no wildcard).
- **Supabase**: the free tier is enough for this app's scale.

## Notes for whoever picks this up next

- The daily caps (10 sessions and 10 deep dives per user per day, in
  `backend/src/routes/coach.ts` and `backend/src/routes/deepDive.ts`) are
  checked against UTC calendar days, not the user's local timezone — simple
  and unambiguous, but worth knowing if usage patterns ever look off near
  midnight UTC.
- All Anthropic calls use forced tool-use (`tool_choice`) rather than parsing
  freeform text, so the structured fields are always guaranteed to be
  present — see `backend/src/lib/anthropic.ts`.
- Related topics are generated inside the same AI call as the coaching
  response (one field in the same tool schema), not a second call — one
  round of latency and cost, and the topics can't arrive without the
  coaching. They're stored on the session row so replaying an old session
  shows the same topics it originally offered.
- There's a burst rate limiter (5 requests/minute/IP) on all `/api` routes
  independent of the daily caps, using an in-memory store. If the backend is
  ever scaled to multiple instances, that store won't be shared across them —
  swap it for something like Redis at that point.
- Frontend and backend each keep their own copy of the domain types
  (`src/types/domain.ts`) rather than sharing a package — fine at this size,
  but worth promoting to a shared workspace package if the app grows.
