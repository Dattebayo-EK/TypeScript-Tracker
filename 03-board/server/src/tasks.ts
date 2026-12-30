import { Router, type RequestHandler } from 'express';
import type { Task } from './generated/prisma/client.js';
import { authenticate, requireAdmin } from './auth.js';
import { db } from './db.js';
import { HttpError } from './errors.js';
import { parseId, parseNewTask, parseTaskPatch } from './validation.js';

type ById = { id: string };

const list: RequestHandler<{}, Task[], unknown> = async (_req, res) => {
  res.json(await db.task.findMany({ orderBy: { id: 'asc' } }));
};

const get: RequestHandler<ById, Task, unknown> = async (req, res) => {
  const id = parseId(req.params.id);
  const task = await db.task.findUnique({ where: { id } });
  if (!task) throw new HttpError(404, 'Задача не найдена');
  res.json(task);
};

const create: RequestHandler<{}, Task, unknown> = async (req, res) => {
  const data = parseNewTask(req.body);
  const task = await db.task.create({ data });
  res.status(201).location('/api/tasks/' + task.id).json(task);
};

const update: RequestHandler<ById, Task, unknown> = async (req, res) => {
  const id = parseId(req.params.id);
  const data = parseTaskPatch(req.body);
  res.json(await db.task.update({ where: { id }, data }));
};

const remove: RequestHandler<ById, void, unknown> = async (req, res) => {
  const id = parseId(req.params.id);
  await db.task.delete({ where: { id } });
  res.status(204).end();
};

export const tasksRouter = Router();
tasksRouter.get('/', authenticate, list);
tasksRouter.get('/:id', authenticate, get);
tasksRouter.post('/', authenticate, requireAdmin, create);
tasksRouter.patch('/:id', authenticate, requireAdmin, update);
tasksRouter.delete('/:id', authenticate, requireAdmin, remove);
