import { Router } from 'express';

export const healthRouter = Router();

// Unauthenticated liveness check for Railway/Render's health monitoring.
healthRouter.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});
