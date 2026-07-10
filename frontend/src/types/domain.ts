// Shared domain types for the frontend. Mirrors backend/src/types/domain.ts —
// kept as a hand-duplicated pair rather than a shared package because this is
// a two-service MVP; if the app grows, promote this to a shared workspace package.

export const CATEGORIES = [
  'strategy',
  'priorities',
  'relationships',
  'process',
  'reflection',
] as const;

export type Category = (typeof CATEGORIES)[number];

// The four structured fields a coaching response always has.
export interface CoachingContent {
  opener: string;
  framing: string;
  next_action: string;
  manager_question: string;
}

// A full row from the `sessions` table, as returned by Supabase or the backend.
export interface SessionRow extends CoachingContent {
  id: string;
  user_id: string;
  category: Category;
  situation: string;
  // 2-4 tappable topic titles generated alongside the coaching. Rows created
  // before migration 0002 default to an empty list.
  related_topics: string[];
  created_at: string;
}

// The four cards of a topic deep dive, as returned by POST /api/deep-dive.
export interface DeepDiveRow {
  id: string;
  user_id: string;
  topic: string;
  tenures_take: string;
  what_to_do: string;
  try_this: string;
  reflection: string;
  created_at: string;
}

// Human-readable labels + the category-specific prompt shown above the
// textarea. Ported from the prototype's script.js `categoryMeta`.
export const CATEGORY_META: Record<Category, { label: string; icon: string; prompt: string }> = {
  strategy: { label: 'Strategy', icon: '◈', prompt: 'What strategic situation are you navigating?' },
  priorities: { label: 'Priorities', icon: '◎', prompt: "What's competing for your attention right now?" },
  relationships: { label: 'Relationships', icon: '◇', prompt: "What's happening with a colleague or client?" },
  process: { label: 'Process', icon: '▷', prompt: 'What process or system has you stuck?' },
  reflection: { label: 'Reflection', icon: '○', prompt: 'What are you sitting with today?' },
};

// Identity-level sentences shown on unlocked Growth panel tiles — what having
// at least one session in that category says about the person. Ported
// verbatim from the prototype's `capabilitySentences`.
export const CAPABILITY_SENTENCES: Record<Category, string> = {
  strategy: 'You slowed down before acting.',
  priorities: 'You know when to force a choice.',
  relationships: 'You reached out instead of pulling back.',
  process: 'You asked for the map instead of guessing.',
  reflection: 'You turned uncertainty into a question.',
};
