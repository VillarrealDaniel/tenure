// Shared domain types for the backend. Mirrors frontend/src/types/domain.ts —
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

export function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value);
}

// The four structured fields a coaching response always has, whether it just
// came back from Anthropic or was read back out of the `sessions` table.
export interface CoachingContent {
  opener: string;
  framing: string;
  next_action: string;
  manager_question: string;
}

// What the coaching AI call actually returns: the four blocks above, plus
// 2-4 short related-topic titles the user can tap for a deep dive.
export interface CoachingResult extends CoachingContent {
  related_topics: string[];
}

// A full row from the `sessions` table.
export interface SessionRow extends CoachingContent {
  id: string;
  user_id: string;
  category: Category;
  situation: string;
  related_topics: string[];
  created_at: string;
}

// The four cards of a topic deep dive (see routes/deepDive.ts).
export interface DeepDiveContent {
  tenures_take: string;
  what_to_do: string;
  try_this: string;
  reflection: string;
}

// A full row from the `deep_dives` table.
export interface DeepDiveRow extends DeepDiveContent {
  id: string;
  user_id: string;
  topic: string;
  created_at: string;
}
