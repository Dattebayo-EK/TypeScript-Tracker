# Этап 2. HTTP API трекера задач

Требуется Node.js 24 LTS. Сервер хранит задачи в SQLite.

## Первый запуск

Выполните команды в PowerShell из папки `02-api`.

```powershell
npm ci
Copy-Item .env.example .env
node -e "require('fs').closeSync(require('fs').openSync('dev.db','a'))"
npx prisma migrate deploy
npx prisma generate
npm run check
npm run build
npm run start
```

API доступен по адресу http://127.0.0.1:3000/api/tasks.
Проверка сервера — http://127.0.0.1:3000/health.

Для остановки нажмите `Ctrl+C`. Для повторного запуска выполните `npm run start`.

## Проверка API

Откройте [requests.http](./requests.http) в VS Code с расширением REST Client.
Выполните запросы по порядку на пустой базе. Все 28 запросов в 12 сценариях
вернули ожидаемые коды и данные, указанные в файле.

Запросы `first` и `second` создают задачи. Их идентификаторы подставляются
в последующие запросы. Перед пунктом 11 перезапустите сервер, сохранив
`dev.db`. В списке должна остаться одна задача «Проверить API» со статусом
`done`. В пункте 12 запрос с файлом [oversized.json](./oversized.json)
превышает лимит 10 КБ и возвращает `413`.
