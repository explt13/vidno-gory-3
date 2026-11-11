# Видно горы?

В Алматы качество воздуха проще всего проверить, выглянув в окно: если горы видно, дышать можно, если нет, над городом смог. Сервис собирает такие наблюдения от жителей по районам: видно ли горы и какие именно вершины, и выдаёт сводку за сегодня.

REST API на Node.js (Express), PostgreSQL и ORM Sequelize. Всё запускается через Docker Compose.

## Модели и связи

```
districts 1 ──── N reports N ──── M peaks
                         (report_peaks)
```

- `District` — район города. `District.hasMany(Report)`, one-to-many.
- `Report` — наблюдение: видимость (`yes` / `partly` / `no`), комментарий, время.
- `Peak` — вершина (Пик Талгар, Большой Алматинский пик и другие). `Report.belongsToMany(Peak)`, many-to-many через `report_peaks`.

Модели описаны в `api/src/models.js`.

## Архитектура

```
  Postman / браузер
        │  localhost:8080
        ▼
┌──────────────┐   сеть backend   ┌──────────────┐
│ api          │ ───────────────▶ │ db           │
│ Node.js      │     db:5432      │ PostgreSQL   │
│ порт 3000    │                  │              │
└──────────────┘                  └──────┬───────┘
                                         │
                                  volume pgdata
```

- `api` собирается из `api/Dockerfile`, наружу открыт только его порт (`APP_PORT` → 3000).
- `db` — образ `postgres:17-alpine`, снаружи недоступен. API обращается к нему по имени сервиса `db` в сети `backend`.
- Данные лежат в named volume `pgdata` и переживают пересоздание контейнеров.
- `api` стартует после того, как прошёл healthcheck базы (`pg_isready`).
- При первом запуске `db/init.sql` создаёт таблицы и заполняет районы, вершины и несколько наблюдений.

## Запуск

```bash
cp .env.example .env    # и поменять пароль
docker compose up --build
```

API: http://localhost:8080.

Остановить: `Ctrl + C`, затем `docker compose down`, данные останутся. Сбросить базу и заново выполнить `db/init.sql`: `docker compose down -v`.

## Переменные окружения

| Переменная | Описание | Пример |
|---|---|---|
| `POSTGRES_DB` | имя базы | `vidno_gory` |
| `POSTGRES_USER` | пользователь базы | `gory` |
| `POSTGRES_PASSWORD` | пароль базы | — |
| `APP_PORT` | порт API на хосте | `8080` |

В контейнер `api` они попадают как `DB_NAME`, `DB_USER`, `DB_PASSWORD`, плюс `DB_HOST=db` и `DB_PORT=5432` (см. `compose.yaml`). `.env` в Git не коммитится, в репозитории только `.env.example`.

## API

| Метод | URL | Описание |
|---|---|---|
| GET | `/districts` | список районов |
| GET | `/districts/{slug}` | один район |
| GET | `/districts/{slug}/reports` | наблюдения района |
| GET | `/peaks` | список вершин |
| GET | `/peaks/{id}` | одна вершина |
| GET | `/peaks/{id}/reports` | наблюдения, где видно вершину |
| POST | `/peaks` | создать вершину |
| PATCH | `/peaks/{id}` | изменить вершину |
| DELETE | `/peaks/{id}` | удалить вершину |
| GET | `/reports` | список наблюдений |
| GET | `/reports/{id}` | одно наблюдение |
| POST | `/reports` | создать наблюдение |
| PUT | `/reports/{id}` | изменить наблюдение |
| DELETE | `/reports/{id}` | удалить наблюдение |
| GET | `/today` | сводка за сегодня |
| GET | `/health` | проверка связи с базой |

Параметры, тела запросов и ответы: [docs/API.md](docs/API.md).

## Postman

[postman/vidno-gory.postman_collection.json](postman/vidno-gory.postman_collection.json): Import в Postman. Адрес сервера в переменной коллекции `baseUrl`. Коллекцию можно запустить целиком (Run collection): она сама создаёт вершину и наблюдение, проверяет их и удаляет.

## Структура

```
compose.yaml
.env.example
db/init.sql                  схема базы и начальные данные
api/Dockerfile
api/package.json
api/src/server.js            запуск, подключение роутов, обработка ошибок
api/src/db.js                подключение Sequelize к Postgres
api/src/models.js            модели и связи
api/src/routes/              эндпоинты: districts, peaks, reports, stats
docs/API.md                  документация API
postman/                     коллекция для Postman
```
