import type {
  Priority,
  Result,
  Task,
  TaskPatch,
  TaskStatus,
} from './models.js';
import { findById } from './utils.js';
import { parseTitle } from './validation.js';

const tasks: Task[] = [];
let nextId = 1;

export function createTask(
  rawTitle: unknown,
  priority: Priority,
): Result<Task> {
  const title = parseTitle(rawTitle);
  if (!title.ok) return title;

  const task: Task = {
    id: nextId++,
    title: title.value,
    status: 'todo',
    priority,
  };
  tasks.push(task);
  return { ok: true, value: { ...task } };
}

export function updateTask(id: number, patch: TaskPatch): Result<Task> {
  const task = findById(tasks, id);
  if (!task) return { ok: false, error: 'Задача не найдена' };

  if ('title' in patch) {
    const title = parseTitle(patch.title);
    if (!title.ok) return title;
    task.title = title.value;
  }
  if ('priority' in patch) task.priority = patch.priority;
  return { ok: true, value: { ...task } };
}

export function changeStatus(id: number, status: TaskStatus): Result<Task> {
  const task = findById(tasks, id);
  if (!task) return { ok: false, error: 'Задача не найдена' };
  task.status = status;
  return { ok: true, value: { ...task } };
}

export function findTask(id: number): Task | undefined {
  const task = findById(tasks, id);
  return task ? { ...task } : undefined;
}

export function listTasks(status?: TaskStatus): Task[] {
  return tasks
    .filter((task) => status === undefined || task.status === status)
    .map((task) => ({ ...task }));
}

export function getStats(): Record<TaskStatus, number> {
  const counts = { todo: 0, doing: 0, done: 0 };
  for (const task of tasks) counts[task.status]++;
  return counts;
}
