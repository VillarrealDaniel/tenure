import { Router } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { requireAuth } from '../middleware/requireAuth.js';
import { getCoaching } from '../lib/anthropic.js';
import { isCategory, type SessionRow } from '../types/domain.js';

export const coachRouter = Router();

const DAILY_SESSION_LIMIT = 10;
const MIN_SITUATION_LENGTH = 20;
const MAX_SITUATION_LENGTH = 2000;
const HISTORY_SIZE = 5;

coachRouter.post('/coach', requireAuth, async (req, res) => {
  const supabase = req.supabase!;
  const userId = req.userId!;

  // --- 1. Validate the request body. Never trust `category` into the DB or
  // the prompt without checking it against the known allowlist first. ---
  const { category, situation } = req.body ?? {};
  const trimmedSituation = typeof situation === 'string' ? situation.trim() : '';

  if (
    !isCategory(category) ||
    trimmedSituation.length < MIN_SITUATION_LENGTH ||
    trimmedSituation.length > MAX_SITUATION_LENGTH
  ) {
    res.status(400).json({
      error: 'invalid_request',
      message: `Provide a valid category and a situation between ${MIN_SITUATION_LENGTH} and ${MAX_SITUATION_LENGTH} characters.`,
    });
    return;
  }

  // --- 2. Enforce the daily cap, authoritatively, server-side. ---
  // "Today" is a UTC calendar day — simple and unambiguous for a per-user
  // daily quota. Documented here so it isn't "fixed" into local time later,
  // which would just move the ambiguity to which user's timezone counts.
  const startOfUtcDay = new Date();
  startOfUtcDay.setUTCHours(0, 0, 0, 0);

  const { count, error: countError } = await supabase
    .from('sessions')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', startOfUtcDay.toISOString());

  if (countError) {
    res.status(500).json({ error: 'storage_error', message: 'Could not check today\'s usage. Please try again.' });
    return;
  }

  if ((count ?? 0) >= DAILY_SESSION_LIMIT) {
    res.status(429).json({
      error: 'daily_limit_reached',
      message: `You've reached today's limit of ${DAILY_SESSION_LIMIT} coaching sessions. Come back tomorrow.`,
    });
    return;
  }

  // --- 3. Fetch recent history for context. ---
  const { data: history, error: historyError } = await supabase
    .from('sessions')
    .select('category, situation, next_action, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(HISTORY_SIZE);

  if (historyError) {
    res.status(500).json({ error: 'storage_error', message: 'Could not load your session history. Please try again.' });
    return;
  }

  // --- 4. Call Anthropic. ---
  let coaching;
  try {
    coaching = await getCoaching(category, trimmedSituation, history ?? []);
  } catch (err) {
    // Log the real error server-side for debugging; never forward raw
    // provider error text to the client.
    console.error('Anthropic call failed:', err instanceof Anthropic.APIError ? err.message : err);
    res.status(502).json({
      error: 'coach_unavailable',
      message: "Tenure's coaching engine is temporarily unavailable. Please try again in a moment.",
    });
    return;
  }

  // --- 5. Persist the session. ---
  const { data: inserted, error: insertError } = await supabase
    .from('sessions')
    .insert({
      user_id: userId,
      category,
      situation: trimmedSituation,
      opener: coaching.opener,
      framing: coaching.framing,
      next_action: coaching.next_action,
      manager_question: coaching.manager_question,
      // Stored with the session so replaying it from the sidebar shows the
      // same topic suggestions it originally offered.
      related_topics: coaching.related_topics,
    })
    .select()
    .single();

  if (insertError || !inserted) {
    res.status(500).json({ error: 'storage_error', message: 'Something went wrong saving your session. Please try again.' });
    return;
  }

  res.status(200).json({ session: inserted as SessionRow });
});
