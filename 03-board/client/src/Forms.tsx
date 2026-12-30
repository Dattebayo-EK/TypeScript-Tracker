import { useState, type FormEvent } from 'react';
import { login } from './api';
import { isPriority, isStatus } from './contracts';
import type { LoginResponse, Priority, Task, TaskStatus } from './contracts';

type LoginFormProps = {
  onSuccess: (result: LoginResponse) => void;
};

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const session = await login({ email, password });
      setPassword('');
      onSuccess(session);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Ошибка входа');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="login" onSubmit={submit}>
      <h2>Вход</h2>
      <label>Email
        <input type="email" autoComplete="off" required disabled={busy}
          value={email} onChange={(event) => setEmail(event.currentTarget.value)} />
      </label>
      <label>Пароль
        <input type="password" autoComplete="off" required disabled={busy}
          value={password} onChange={(event) => setPassword(event.currentTarget.value)} />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Вход…' : 'Войти'}</button>
    </form>
  );
}

type TaskFormProps = {
  initialTask: Task | null;
  busy: boolean;
  onSubmit: (fields: { title: string; priority: Priority; status: TaskStatus }) => Promise<void>;
  onCancel: () => void;
};

export function TaskForm({ initialTask, busy, onSubmit, onCancel }: TaskFormProps) {
  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [priority, setPriority] = useState<Priority>(initialTask?.priority ?? 'normal');
  const [status, setStatus] = useState<TaskStatus>(initialTask?.status ?? 'todo');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!busy) void onSubmit({ title, priority, status });
  }

  return (
    <form className="editor" onSubmit={submit}>
      <h2>{initialTask ? 'Задача №' + initialTask.id : 'Новая задача'}</h2>
      <label>Заголовок
        <input value={title} required disabled={busy}
          onChange={(event) => setTitle(event.currentTarget.value)} />
      </label>
      <label htmlFor="priority">Приоритет
        <select id="priority" value={priority} disabled={busy} onChange={(event) => {
          const value = event.currentTarget.value;
          if (isPriority(value)) setPriority(value);
        }}>
          <option value="low">low</option>
          <option value="normal">normal</option>
          <option value="high">high</option>
        </select>
      </label>
      {initialTask && <label htmlFor="status">Статус
        <select id="status" value={status} disabled={busy} onChange={(event) => {
          const value = event.currentTarget.value;
          if (isStatus(value)) setStatus(value);
        }}>
          <option value="todo">todo</option>
          <option value="doing">doing</option>
          <option value="done">done</option>
        </select>
      </label>}
      <div className="actions">
        <button className="primary" disabled={busy}>{initialTask ? 'Сохранить' : 'Создать'}</button>
        {initialTask && <button type="button" disabled={busy} onClick={onCancel}>Отмена</button>}
      </div>
    </form>
  );
}
