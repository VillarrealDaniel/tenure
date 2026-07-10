import type { Category, DeepDiveRow, SessionRow } from '../types/domain';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

// Structured error shape returned by every non-2xx response from POST /api/coach
// (see backend/src/routes/coach.ts). Thrown so callers can branch on `code`
// (e.g. show a distinct "come back tomorrow" message for daily_limit_reached)
// rather than parsing the display `message` string.
export class CoachRequestError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

// Shared POST helper for the two backend endpoints. Everything else
// (reading history, growth stats) queries Supabase directly.
async function postToBackend<T>(path: string, accessToken: string, payload: unknown): Promise<T> {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  const body = await response.json();

  if (!response.ok) {
    throw new CoachRequestError(body.error ?? 'unknown_error', body.message ?? 'Something went wrong.');
  }

  return body as T;
}

// Creates a new coaching session (the three blocks + related topics).
export async function requestCoaching(
  accessToken: string,
  category: Category,
  situation: string
): Promise<SessionRow> {
  const body = await postToBackend<{ session: SessionRow }>('/api/coach', accessToken, { category, situation });
  return body.session;
}

// Expands one related topic into the four deep-dive cards.
export async function requestDeepDive(accessToken: string, topic: string): Promise<DeepDiveRow> {
  const body = await postToBackend<{ deepDive: DeepDiveRow }>('/api/deep-dive', accessToken, { topic });
  return body.deepDive;
}
