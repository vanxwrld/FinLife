import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { authLimiter, generalApiLimiter } from './config/rateLimiter.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRouter from './routes/auth.js';
import dataRouter from './routes/data.js';
import groupsRouter from './routes/groups.js';
import notificationsRouter from './routes/notifications.js';
import transactionsRouter from './routes/transactions.js';

const app = express();

app.use(helmet());

const defaultOrigins = [
  'http://localhost:8081',
  'http://localhost:19006',
  'http://localhost:3000',
];
const extraOrigins = (process.env.CORS_ORIGINS ?? '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);
const allowedOrigins = new Set([...defaultOrigins, ...extraOrigins]);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin tidak diizinkan oleh CORS policy'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '100kb' }));
app.use('/api/', generalApiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    status: 'ok',
    app: 'FinLife Backend API (Supabase)',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authLimiter, authRouter);
app.use('/api/data', dataRouter);
app.use('/api/groups', groupsRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/notifications', notificationsRouter);

app.use((_req, res) => {
  res.status(404).json({ ok: false, error: 'Endpoint tidak ditemukan.' });
});

app.use(errorHandler);

export default app;
