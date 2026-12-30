import express from 'express';
import { errorHandler, HttpError } from './errors.js';
import { authenticate, login, me } from './auth.js';
import { tasksRouter } from './tasks.js';

export const app = express();

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'tasks-api' });
});

app.use((req, _res, next) => {
  if ((req.method === 'POST' || req.method === 'PATCH') && !req.is('application/json')) {
    return next(new HttpError(415, 'Требуется application/json'));
  }
  next();
});
app.use(express.json({ limit: '10kb' }));
app.post('/api/auth/login', login);
app.get('/api/me', authenticate, me);
app.use('/api/tasks', tasksRouter);
app.use((_req, _res, next) => next(new HttpError(404, 'Маршрут не найден')));
app.use(errorHandler);
