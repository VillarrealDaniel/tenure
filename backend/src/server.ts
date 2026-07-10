// Must be the first import — populates process.env from backend/.env before
// any other module (lib/supabase.ts, lib/anthropic.ts) reads it at load time.
import 'dotenv/config';

import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { healthRouter } from './routes/health.js';
import { coachRouter } from './routes/coach.js';
import { deepDiveRouter } from './routes/deepDive.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT ?? 3001;

// Locked to the one known frontend origin — no wildcard. Auth is a Bearer
// token (not a cookie), so `credentials` doesn't need to be true here, which
// keeps the CORS surface a bit tighter.
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN,
    credentials: false,
  })
);

app.use(express.json());

// Independent of the 10/day product cap: this guards against a burst of
// rapid-fire requests (a buggy retry loop, or a valid-credential user
// hammering the endpoint) within a short window. In-memory store is fine at
// this app's 2-user scale; if the backend is ever run as multiple instances,
// swap this for a shared store (e.g. Redis) since in-memory counters don't
// sync across processes.
const coachRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(healthRouter);
// The burst limiter covers every /api route — coaching and deep dives share
// one 5-requests-per-minute window per IP.
app.use('/api', coachRateLimiter, coachRouter, deepDiveRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Tenure backend listening on port ${PORT}`);
});
