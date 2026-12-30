import { deepStrictEqual } from 'node:assert';
import {
  changeStatus,
  createTask,
  findTask,
  getStats,
  listTasks,
  updateTask,
} from './tasks.js';
import { parsePriority } from './validation.js';

function check(input: string, expected: unknown, actual: unknown): void {
  console.log(input);
  console.log('Ожидалось:', expected);
  console.log('Получено:', actual);
  deepStrictEqual(actual, expected);
}

function checkError(input: string, result: { ok: boolean; error?: string }) {
  check(
    input,
    { ok: false, message: true },
    {
      ok: result.ok,
      message: Boolean(result.error?.trim()),
    },
  );
}

function checkService(): void {
  check('Пустой список', [], listTasks());
  check('Начальная статистика', { todo: 0, doing: 0, done: 0 }, getStats());

  const first = {
    id: 1,
    title: 'Разобрать union',
    priority: 'normal',
    status: 'todo',
  };
  check(
    'Создать "  Разобрать union  "',
    { ok: true, value: first },
    createTask('  Разобрать union  ', 'normal'),
  );

  for (const raw of [null, 42, '   ', 'а'.repeat(81)]) {
    checkError('Заголовок: ' + JSON.stringify(raw), createTask(raw, 'low'));
    check('Список после ошибки', [first], listTasks());
  }
  const title = 'а'.repeat(80);
  check(
    '80 символов, следующий id = 2',
    { ok: true, value: { id: 2, title, status: 'todo', priority: 'low' } },
    createTask(title, 'low'),
  );

  check('Приоритет high', { ok: true, value: 'high' }, parsePriority('high'));
  for (const raw of ['urgent', null, ' HIGH ']) {
    checkError('Приоритет: ' + JSON.stringify(raw), parsePriority(raw));
  }

  check('Поиск 999', undefined, findTask(999));
  checkError('Обновить 999', updateTask(999, { title: 'Новый' }));
  checkError('Сменить статус 999', changeStatus(999, 'doing'));
  checkError(
    'Заголовок из пробелов и приоритет high',
    updateTask(1, { title: '  ', priority: 'high' }),
  );
  check('Оба поля сохранились', first, findTask(1));
  check('Пустой patch', { ok: true, value: first }, updateTask(1, {}));
  check('Повтор todo', { ok: true, value: first }, changeStatus(1, 'todo'));

  const patch = {
    title: '  Практика  ',
    priority: 'high' as const,
    id: 9,
    status: 'done',
  };
  const changed = { ...first, title: 'Практика', priority: 'high' };
  const result = updateTask(1, patch);
  check(
    'Изменить заголовок и приоритет с лишними id и status',
    { ok: true, value: changed },
    result,
  );
  if (result.ok) result.value.title = 'Изменено снаружи';
  const snapshot = findTask(1);
  if (snapshot) snapshot.title = 'Изменено снаружи';
  const row = listTasks()[0];
  if (row) row.title = 'Изменено снаружи';
  check('Изменение копий', changed, findTask(1));
}

function checkStats(): void {
  for (const title of ['A', 'B', 'C', 'D']) {
    const result = createTask(title, 'normal');
    check('Создать ' + title, true, result.ok);
  }
  check('B → doing', true, changeStatus(2, 'doing').ok);
  check('C → done', true, changeStatus(3, 'done').ok);
  check('Статистика', { todo: 2, doing: 1, done: 1 }, getStats());
  check(
    'Список todo',
    ['A', 'D'],
    listTasks('todo').map((task) => task.title),
  );
}

if (process.argv.includes('--stats')) {
  checkStats();
} else {
  checkService();
}
console.log('Все проверки пройдены.');
