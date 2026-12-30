export type Role = 'user' | 'admin';
export type TaskStatus = 'todo' | 'doing' | 'done';
export type Priority = 'low' | 'normal' | 'high';
export type Task = { id: number; title: string; status: TaskStatus; priority: Priority };
export type TaskPatch = Partial<Pick<Task, 'title' | 'priority' | 'status'>>;
export type PublicUser = { id: number; email: string; role: Role };
export type LoginInput = { email: string; password: string };
export type LoginResponse = { accessToken: string; user: PublicUser };

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isStatus(value: unknown): value is TaskStatus {
  return value === 'todo' || value === 'doing' || value === 'done';
}

export function isPriority(value: unknown): value is Priority {
  return value === 'low' || value === 'normal' || value === 'high';
}

function isId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export function isTask(value: unknown): value is Task {
  return isRecord(value) && isId(value.id) && typeof value.title === 'string' &&
    value.title.length >= 1 && value.title.length <= 80 && value.title === value.title.trim() &&
    isStatus(value.status) && isPriority(value.priority);
}

export function isPublicUser(value: unknown): value is PublicUser {
  return isRecord(value) && isId(value.id) && typeof value.email === 'string' &&
    value.email.length > 0 && (value.role === 'user' || value.role === 'admin');
}

export function isLoginResponse(value: unknown): value is LoginResponse {
  return isRecord(value) && typeof value.accessToken === 'string' &&
    value.accessToken.length > 0 && isPublicUser(value.user);
}
