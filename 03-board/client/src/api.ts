import { isLoginResponse, isPublicUser, isRecord, isTask } from './contracts';
import type { LoginInput, LoginResponse, Priority, PublicUser, Task, TaskPatch } from './contracts';

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

async function request(path: string, method: string, token?: string, body?: object): Promise<unknown> {
  const headers = new Headers();
  if (token) headers.set('Authorization', 'Bearer ' + token);
  const options: RequestInit = { method, headers };
  if (body) {
    headers.set('Content-Type', 'application/json');
    options.body = JSON.stringify(body);
  }
  const response = await fetch(path, options);
  if (response.status === 204) return undefined;
  const value: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = isRecord(value) && typeof value.error === 'string'
      ? value.error : 'Ошибка запроса';
    throw new ApiError(response.status, message);
  }
  return value;
}

function readTask(value: unknown): Task {
  if (!isTask(value)) throw new Error('Неверные данные задачи');
  return value;
}

export async function login(input: LoginInput): Promise<LoginResponse> {
  const value = await request('/api/auth/login', 'POST', undefined, input);
  if (!isLoginResponse(value)) throw new Error('Неверный ответ при входе');
  return value;
}

export async function getMe(token: string): Promise<PublicUser> {
  const value = await request('/api/me', 'GET', token);
  if (!isPublicUser(value)) throw new Error('Неверные данные профиля');
  return value;
}

export async function listTasks(token: string): Promise<Task[]> {
  const value = await request('/api/tasks', 'GET', token);
  if (!Array.isArray(value) || !value.every(isTask)) throw new Error('Неверный список задач');
  return value;
}

export async function createTask(token: string, input: {
  title: string;
  priority?: Priority;
}): Promise<Task> {
  return readTask(await request('/api/tasks', 'POST', token, input));
}

export async function updateTask(token: string, taskId: number, patch: TaskPatch): Promise<Task> {
  const task = readTask(await request('/api/tasks/' + taskId, 'PATCH', token, patch));
  if (task.id !== taskId) throw new Error('Сервер вернул другую задачу');
  return task;
}

export async function deleteTask(token: string, taskId: number): Promise<void> {
  const value = await request('/api/tasks/' + taskId, 'DELETE', token);
  if (value !== undefined) throw new Error('Неверный ответ при удалении');
}
