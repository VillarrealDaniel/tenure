import type { NextFunction, Request, Response } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { anonSupabase, supabaseForUser } from '../lib/supabase.js';

// Augment Express's Request type so route handlers get typed access to the
// verified user id and their RLS-scoped Supabase client, instead of `any`.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
      supabase?: SupabaseClient;
    }
  }
}

// Verifies the caller's Supabase access token and attaches:
//   req.userId    — the verified user's id (never trust a client-supplied user id)
//   req.supabase  — a Supabase client scoped to that user's JWT, so every
//                   downstream query is enforced by Postgres RLS
//
// `supabase.auth.getUser(token)` calls out to Supabase's auth server and
// validates the token's signature and expiry — this is the supported way to
// verify a JWT server-side without reimplementing JWT verification by hand.
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;

  if (!token) {
    res.status(401).json({ error: 'unauthorized', message: 'Missing bearer token.' });
    return;
  }

  const { data, error } = await anonSupabase.auth.getUser(token);

  if (error || !data.user) {
    res.status(401).json({ error: 'unauthorized', message: 'Invalid or expired session.' });
    return;
  }

  req.userId = data.user.id;
  req.supabase = supabaseForUser(token);
  next();
}
