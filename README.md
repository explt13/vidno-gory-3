# Видно горы?

В Алматы качество воздуха проще всего проверить, выглянув в окно: если горы видно, дышать можно, если нет, над городом смог. Сервис собирает такие наблюдения от жителей по районам: видно ли горы и какие именно вершины, и показывает сводку за сегодня по каждому району и по городу.

- **Гость** видит сводку за сегодня, ленту наблюдений с поиском и фильтрами, страницы районов и вершин.
- **Зарегистрированный пользователь** добавляет свои наблюдения, редактирует и удаляет их, видит раздел «Мои наблюдения», выбирает свой район (он показывается первым на главной), меняет профиль и пароль, может удалить аккаунт.
- **Админ** дополнительно ведёт список вершин и может удалить любое наблюдение.

Стек: React (Vite) на фронтенде, Node.js + Express и ORM Sequelize на бэкенде, PostgreSQL. Всё запускается через Docker Compose.

## Запуск

```bash
cp .env.example .env    # и поменять POSTGRES_PASSWORD
docker compose up --build
```

Сайт: http://localhost:8080. API: http://localhost:8080/api.

Остановить: `Ctrl + C`, затем `docker compose down`, данные останутся в volume. Сбросить базу и заново выполнить `db/init.sql`: `docker compose down -v`.

> Если раньше запускалась прошлая версия проекта, один раз нужно `docker compose down -v`: в базе появились таблицы `users` и `sessions`, а `init.sql` выполняется только на пустом volume.

### Как сделать админа

Готовых аккаунтов в проекте нет. Зарегистрируйся на сайте, потом выдай себе роль:

```bash
docker compose exec api node src/scripts/make-admin.js <username>
```

После этого на странице «Вершины» появятся кнопки добавить, изменить и удалить.

## Архитектура

```
        браузер / Postman
              │  localhost:8080
              ▼
┌──────────────────────────┐
│ web: nginx               │  отдаёт собранный React,
│ /      → index.html      │  /api/* передаёт в api
│ /api/* → api:3000        │
└────────────┬─────────────┘
             │ сеть frontend
             ▼
┌──────────────────────────┐
│ api: Node.js + Express   │
│ порт 3000 (только внутри)│
└────────────┬─────────────┘
             │ сеть backend, db:5432
             ▼
┌──────────────────────────┐
│ db: PostgreSQL 17        │── volume pgdata
└──────────────────────────┘
```

- Наружу открыт только порт `web` (`APP_PORT` → 80). `api` и `db` снаружи недоступны.
- Сети разделены: `web` видит только `api` (сеть `frontend`), база доступна только `api` (сеть `backend`).
- Порядок запуска: `db` → (healthcheck `pg_isready`) → `api` → (healthcheck `/api/health`) → `web`.
- `web` собирается в два этапа (`web/Dockerfile`): Node собирает React, а в итоговый образ попадает только nginx и готовые файлы.
- nginx на любой незнакомый адрес отдаёт `index.html`, поэтому страницы вроде `/reports?district=medeu&page=2` открываются и после перезагрузки.

## Модели и связи

```
districts 1 ──── N reports N ──── M peaks
    │                │         (report_peaks)
    │                N
    │                │
    └─ 1 ── N ─── users 1 ──── N sessions
      (home_district)
```

| Модель | Что хранит | Связи |
|---|---|---|
| `District` | район города | `hasMany(Report)` |
| `Report` | наблюдение: видимость (`yes` / `partly` / `no`), комментарий, время | `belongsTo(District)`, `belongsTo(User)`, `belongsToMany(Peak)` |
| `Peak` | вершина (Пик Талгар, БАП и другие) | `belongsToMany(Report)` через `report_peaks` |
| `User` | пользователь, bcrypt-хэш пароля, роль, свой район | `hasMany(Report)`, `hasMany(Session)`, `belongsTo(District)` |
| `Session` | вход пользователя: sha256 от токена и срок действия | `belongsTo(User)` |

Модели описаны в `api/src/models.js`, таблицы создаёт `db/init.sql`.

Каскады: при удалении пользователя удаляются его наблюдения и сессии, при удалении наблюдения или вершины удаляются их связи в `report_peaks`.

## Как устроен вход

1. `POST /api/auth/register` или `/api/auth/login` проверяет данные, создаёт строку в `sessions` и возвращает случайный токен.
2. Фронтенд хранит токен в `localStorage` и отправляет его в заголовке `Authorization: Bearer <token>` (`web/src/api/client.js`).
3. Middleware `loadUser` (`api/src/auth.js`) находит сессию по хэшу токена и кладёт пользователя в `req.user`. `requireAuth` возвращает 401 без входа, `requireAdmin` возвращает 403 без роли admin.
4. `POST /api/auth/logout` удаляет сессию, токен перестаёт работать.
5. На фронтенде `ProtectedRoute` не пускает гостя на закрытые страницы и отправляет на `/login?next=...`, после входа возвращает обратно.

Права на наблюдения: изменить может только автор, удалить может автор или админ.

## API

24 эндпоинта, полное описание с параметрами, телами и ответами: [docs/API.md](docs/API.md).

| Метод | URL | Доступ |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | все |
| POST | `/api/auth/logout` | user |
| GET, PATCH, DELETE | `/api/me` | user |
| PUT | `/api/me/password` | user |
| GET | `/api/me/reports` | user |
| GET | `/api/districts`, `/api/districts/{slug}`, `/api/districts/{slug}/reports` | все |
| GET | `/api/peaks`, `/api/peaks/{id}`, `/api/peaks/{id}/reports` | все |
| POST, PATCH, DELETE | `/api/peaks`, `/api/peaks/{id}` | admin |
| GET | `/api/reports`, `/api/reports/{id}` | все |
| POST | `/api/reports` | user |
| PUT | `/api/reports/{id}` | автор |
| DELETE | `/api/reports/{id}` | автор или admin |
| GET | `/api/today`, `/api/health` | все |

Списки наблюдений принимают `district`, `visibility`, `peak`, `q` (поиск), `from`, `to`, `sort`, `page`, `limit`, например `GET /api/reports?district=medeu&q=дымка&sort=oldest&page=2`.

## Postman

[postman/vidno-gory.postman_collection.json](postman/vidno-gory.postman_collection.json): Import в Postman, потом Run collection.

- Адрес сервера в переменной коллекции `baseUrl` (`http://localhost:8080/api`).
- Коллекция сама регистрирует двух пользователей, сохраняет токен после входа и подставляет его в следующие запросы, проходит CRUD наблюдений, проверяет права (чужое наблюдение даёт 403) и ошибки, а в конце удаляет созданные аккаунты. Запускать можно сколько угодно раз.
- Папка «8. Админ: вершины» работает, если вписать в переменные `adminLogin` и `adminPassword` данные пользователя, которому выдана роль admin. Пока они пустые, эти запросы пропускаются.

## Страницы фронтенда

| Адрес | Страница | Доступ |
|---|---|---|
| `/` | сводка за сегодня по районам | все |
| `/reports` | лента с поиском, фильтрами, сортировкой и страницами (всё в адресе) | все |
| `/reports/:id` | наблюдение | все |
| `/districts/:slug`, `/peaks/:id` | наблюдения района или вершины | все |
| `/peaks` | вершины, поиск и сортировка; у админа добавление, изменение, удаление | все |
| `/login`, `/register` | вход и регистрация | все |
| `/reports/new`, `/reports/:id/edit` | создать и изменить наблюдение | user |
| `/me/reports` | мои наблюдения | user |
| `/me` | профиль, смена пароля, удаление аккаунта | user |

## Переменные окружения

| Переменная | Описание | Пример |
|---|---|---|
| `POSTGRES_DB` | имя базы | `vidno_gory` |
| `POSTGRES_USER` | пользователь базы | `gory` |
| `POSTGRES_PASSWORD` | пароль базы | — |
| `APP_PORT` | порт сайта на хосте | `8080` |
| `SESSION_DAYS` | сколько дней живёт сессия | `7` |

`.env` в Git не коммитится, в репозитории только `.env.example`. В коде нет паролей, ключей и готовых аккаунтов.

## Разработка без Docker

```bash
# backend (нужен запущенный Postgres)
cd api && npm install
DB_HOST=localhost DB_NAME=vidno_gory DB_USER=gory DB_PASSWORD=... npm start

# frontend, /api проксируется на localhost:3000
cd web && npm install && npm run dev
```

## Структура

```
compose.yaml
.env.example
db/init.sql                    схема базы и начальные данные
api/
  Dockerfile
  src/server.js                запуск, роуты, обработка ошибок
  src/models.js                модели Sequelize и связи
  src/auth.js                  сессии, loadUser, requireAuth, requireAdmin
  src/routes/                  auth, me, districts, peaks, reports, stats
  src/scripts/make-admin.js    выдать роль admin
web/
  Dockerfile                   сборка React + nginx
  nginx.conf                   раздача сайта и прокси /api
  src/api/                     запросы к API (отдельно от компонентов)
  src/context/AuthContext.jsx  текущий пользователь, вход и выход
  src/components/              общие компоненты
  src/pages/                   страницы
docs/API.md                    документация API
postman/                       коллекция для Postman
```
