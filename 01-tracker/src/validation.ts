import type { Priority, Result } from './models.js';

export function parseTitle(value: unknown): Result<string> {
  if (typeof value !== 'string') {
    return { ok: false, error: 'Заголовок должен быть строкой' };
  }
  const title = value.trim();
  if (title.length < 1 || title.length > 80) {
    return { ok: false, error: 'Длина заголовка должна быть от 1 до 80' };
  }
  return { ok: true, value: title };
}

export function parsePriority(value: unknown): Result<Priority> {
  if (value === 'low' || value === 'normal' || value === 'high') {
    return { ok: true, value };
  }
  return { ok: false, error: 'Недопустимый приоритет' };
}
