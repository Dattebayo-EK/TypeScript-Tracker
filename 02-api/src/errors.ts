import type { ErrorRequestHandler } from 'express';

export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  if (error instanceof URIError && 'status' in error && error.status === 400) {
    res.status(400).json({ error: 'Некорректная кодировка параметра пути' });
    return;
  }
  if (error instanceof Error && 'type' in error) {
    if (error.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Некорректный JSON' });
      return;
    }
    if (error.type === 'entity.too.large') {
      res.status(413).json({ error: 'Тело запроса превышает 10 КБ' });
      return;
    }
  }
  if (error instanceof Error && 'code' in error && error.code === 'P2025') {
    res.status(404).json({ error: 'Задача не найдена' });
    return;
  }
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
};
