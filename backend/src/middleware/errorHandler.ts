import type { NextFunction, Request, Response } from 'express';

// Catch-all for anything that reaches Express unhandled (e.g. a thrown error
// in a route we didn't wrap in try/catch). Express 5 forwards rejected async
// handlers here automatically. Keeps error responses consistent and never
// leaks stack traces to the client.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  console.error('Unhandled error:', err);
  if (res.headersSent) return;
  res.status(500).json({ error: 'internal_error', message: 'Something went wrong. Please try again.' });
}
