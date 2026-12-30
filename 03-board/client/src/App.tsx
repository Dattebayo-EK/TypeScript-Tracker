import { useEffect, useState } from 'react';
import { ApiError, createTask, deleteTask, listTasks, updateTask } from './api';
import type { LoginResponse, Priority, Task, TaskStatus } from './contracts';
import { LoginForm, TaskForm } from './Forms';

type TaskRowProps = {
  task: Task;
  canEdit: boolean;
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
};

function TaskRow({ task, canEdit, onEdit, onDelete }: TaskRowProps) {
  return (
    <li>
      <span className="id">#{task.id}</span>
      <strong>{task.title}</strong>
      <span className={task.status}>{task.status}</span>
      <span>{task.priority}</span>
      {canEdit && <div className="actions">
        <button onClick={() => onEdit(task.id)}>Редактировать</button>
        <button className="delete" onClick={() => onDelete(task.id)}>Удалить</button>
      </div>}
    </li>
  );
}

function Board({ session, onLogout }: { session: LoginResponse; onLogout: () => void }) {
  const { accessToken, user } = session;
  const admin = user.role === 'admin';
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [formVersion, setFormVersion] = useState(0);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  function report(cause: unknown) {
    if (cause instanceof ApiError && cause.status === 401) {
      onLogout();
      return;
    }
    setError(cause instanceof ApiError ? cause.message : 'Не удалось получить ответ. Повторите запрос.');
  }

  useEffect(() => {
    let active = true;
    listTasks(accessToken)
      .then((items) => {
        if (active) {
          setTasks(items);
          setLoaded(true);
        }
      })
      .catch((cause) => {
        if (active) report(cause);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => { active = false; };
  }, [accessToken]);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await action();
    } catch (cause) {
      report(cause);
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    const items = await listTasks(accessToken);
    setTasks(items);
    if (selectedId !== null && !items.some((task) => task.id === selectedId)) {
      setSelectedId(null);
    }
    setLoaded(true);
  }

  async function save(fields: { title: string; priority: Priority; status: TaskStatus }) {
    await run(async () => {
      if (selectedId === null) {
        const created = await createTask(accessToken, { title: fields.title, priority: fields.priority });
        setTasks((items) => [...items, created]);
        setFormVersion((version) => version + 1);
      } else {
        const updated = await updateTask(accessToken, selectedId, fields);
        setTasks((items) => items.map((item) => item.id === updated.id ? updated : item));
        setSelectedId(null);
      }
    });
  }

  function remove(id: number) {
    void run(async () => {
      await deleteTask(accessToken, id);
      setTasks((items) => items.filter((item) => item.id !== id));
      if (id === selectedId) setSelectedId(null);
    });
  }

  const selected = tasks.find((task) => task.id === selectedId) ?? null;
  return (
    <>
      <header>
        <span>{user.email} · {user.role}</span>
        <button onClick={onLogout}>Выйти</button>
      </header>
      {admin && loaded && <TaskForm
        key={selectedId ?? 'new-' + formVersion}
        initialTask={selected} busy={busy} onSubmit={save} onCancel={() => setSelectedId(null)}
      />}
      <section>
        <div className="toolbar">
          <h2>Задачи</h2>
          <button disabled={busy} onClick={() => void run(refresh)}>Обновить</button>
        </div>
        {busy && <p role="status">Загрузка…</p>}
        {error && <p role="alert">{error}</p>}
        {loaded && tasks.length === 0 && <p>Список пуст</p>}
        <fieldset disabled={busy} aria-label="Список задач">
          <ul>
            {tasks.map((task) => <TaskRow key={task.id} task={task}
              canEdit={admin} onEdit={setSelectedId} onDelete={remove} />)}
          </ul>
        </fieldset>
      </section>
    </>
  );
}

export function App() {
  const [session, setSession] = useState<LoginResponse | null>(null);
  return (
    <main>
      <h1>Учебная доска задач</h1>
      {session
        ? <Board session={session}
            onLogout={() => setSession((current) => current === session ? null : current)}
          />
        : <LoginForm onSuccess={setSession} />}
    </main>
  );
}
