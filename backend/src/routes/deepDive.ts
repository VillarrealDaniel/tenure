import { Router } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { requireAuth } from '../middleware/requireAuth.js';
import { getDeepDive } from '../lib/anthropic.js';
import type { DeepDiveRow } from '../types/domain.js';

export const deepDiveRouter = Router();

// Deep dives get their own daily cap, separate from coaching sessions —
// they're separate Anthropic calls with their own cost, so leaving them
// uncapped would quietly undo the cost bound the sessions cap provides.
const DAILY_DEEP_DIVE_LIMIT = 10;
const MAX_TOPIC_LENGTH = 200;
const HISTORY_SIZE = 5;

deepDiveRouter.post('/deep-dive', requireAuth, async (req, res) => {
  const supabase = req.supabase!;
  const userId = req.userId!;

  // --- 1. Validate. The topic normally comes from a related_topics list we
  // generated ourselves, but a direct API caller can send anything — treat
  // it like any other untrusted free text. ---
  const { topic } = req.body ?? {};
  const trimmedTopic = typeof topic === 'string' ? topic.trim() : '';

  if (trimmedTopic.length < 1 || trimmedTopic.length > MAX_TOPIC_LENGTH) {
    res.status(400).json({
      error: 'invalid_request',
      message: `Provide a topic between 1 and ${MAX_TOPIC_LENGTH} characters.`,
    });
    return;
  }

  // --- 2. Daily cap (UTC day, same convention as routes/coach.ts). ---
  const startOfUtcDay = new Date();
  startOfUtcDay.setUTCHours(0, 0, 0, 0);

  const { count, error: countError } = await supabase
    .from('deep_dives')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', startOfUtcDay.toISOString());

  if (countError) {
    res.status(500).json({ error: 'storage_error', message: "Could not check today's usage. Please try again." });
    return;
  }

  if ((count ?? 0) >= DAILY_DEEP_DIVE_LIMIT) {
    res.status(429).json({
      error: 'daily_limit_reached',
      message: `You've reached today's limit of ${DAILY_DEEP_DIVE_LIMIT} deep dives. Come back tomorrow.`,
    });
    return;
  }

  // --- 3. Fetch recent coaching history. This is what lets a deep dive be
  // personal for an engaged user while staying general (well-informed
  // new-hire/career-change guidance) for a brand-new one — the prompt
  // handles both cases, we just pass whatever exists. ---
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
  let deepDive;
  try {
    deepDive = await getDeepDive(trimmedTopic, history ?? []);
  } catch (err) {
    console.error('Anthropic deep-dive call failed:', err instanceof Anthropic.APIError ? err.message : err);
    res.status(502).json({
      error: 'coach_unavailable',
      message: "Tenure's coaching engine is temporarily unavailable. Please try again in a moment.",
    });
    return;
  }

  // --- 5. Persist (this row is also what the daily cap counts). ---
  const { data: inserted, error: insertError } = await supabase
    .from('deep_dives')
    .insert({
      user_id: userId,
      topic: trimmedTopic,
      tenures_take: deepDive.tenures_take,
      what_to_do: deepDive.what_to_do,
      try_this: deepDive.try_this,
      reflection: deepDive.reflection,
    })
    .select()
    .single();

  if (insertError || !inserted) {
    res.status(500).json({ error: 'storage_error', message: 'Something went wrong saving your deep dive. Please try again.' });
    return;
  }

  res.status(200).json({ deepDive: inserted as DeepDiveRow });
});
