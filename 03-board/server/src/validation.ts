import type { Priority, Task, TaskStatus } from './generated/prisma/client.js';
import { HttpError } from './errors.js';

type NewTask = { title: string; priority?: Priority };
type TaskPatch = Partial<Pick<Task, 'title' | 'priority' | 'status'>>;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseId(value: unknown): number {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw new HttpError(400, 'Нужен положительный целый id без ведущих нулей');
  }
  const id = Number(value);
  if (!Number.isSafeInteger(id)) throw new HttpError(400, 'Слишком большой id');
  return id;
}

export function parseTitle(value: unknown): string {
  if (typeof value !== 'string') throw new HttpError(400, 'Заголовок должен быть строкой');
  const title = value.trim();
  if (title.length < 1 || title.length > 80) {
    throw new HttpError(400, 'Длина заголовка должна быть от 1 до 80');
  }
  return title;
}

export function parsePriority(value: unknown): Priority {
  if (value === 'low' || value === 'normal' || value === 'high') return value;
  throw new HttpError(400, 'Недопустимый приоритет');
}

export function parseStatus(value: unknown): TaskStatus {
  if (value === 'todo' || value === 'doing' || value === 'done') return value;
  throw new HttpError(400, 'Недопустимый статус');
}

export function parseNewTask(value: unknown): NewTask {
  if (!isRecord(value)) throw new HttpError(400, 'Нужен объект задачи');
  const data: NewTask = { title: parseTitle(value.title) };
  if ('priority' in value) data.priority = parsePriority(value.priority);
  return data;
}

export function parseTaskPatch(value: unknown): TaskPatch {
  if (!isRecord(value)) throw new HttpError(400, 'Нужен объект изменений');
  const patch: TaskPatch = {};
  if ('title' in value) patch.title = parseTitle(value.title);
  if ('priority' in value) patch.priority = parsePriority(value.priority);
  if ('status' in value) patch.status = parseStatus(value.status);
  if (Object.keys(patch).length === 0) {
    throw new HttpError(400, 'Укажите title, priority или status');
  }
  return patch;
}
