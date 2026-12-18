CREATE TABLE districts (
    id   SERIAL PRIMARY KEY,
    slug VARCHAR(32) NOT NULL UNIQUE,
    name VARCHAR(64) NOT NULL
);

CREATE TABLE peaks (
    id       SERIAL PRIMARY KEY,
    name     VARCHAR(64) NOT NULL UNIQUE,
    height_m INTEGER NOT NULL CHECK (height_m > 0)
);

-- пользователи; пароль хранится только как bcrypt-хэш
CREATE TABLE users (
    id               SERIAL PRIMARY KEY,
    username         VARCHAR(32)  NOT NULL UNIQUE,
    email            VARCHAR(254) NOT NULL UNIQUE,
    password_hash    VARCHAR(100) NOT NULL,
    role             VARCHAR(10)  NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    home_district_id INT REFERENCES districts(id),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- пользователь 1 — N сессий; в базе лежит sha256 от токена, а не сам токен
CREATE TABLE sessions (
    id         SERIAL PRIMARY KEY,
    user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash CHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL
);

-- район 1 — N наблюдений, пользователь 1 — N наблюдений
-- user_id пустой только у стартовых наблюдений из этого файла
CREATE TABLE reports (
    id          SERIAL PRIMARY KEY,
    district_id INT NOT NULL REFERENCES districts(id),
    user_id     INT REFERENCES users(id) ON DELETE CASCADE,
    visibility  VARCHAR(10) NOT NULL CHECK (visibility IN ('yes', 'partly', 'no')),
    comment     VARCHAR(280),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX reports_created_at_idx ON reports (created_at);
CREATE INDEX reports_user_id_idx ON reports (user_id);

-- наблюдения N — M вершин: какие вершины было видно
CREATE TABLE report_peaks (
    report_id INT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    peak_id   INT NOT NULL REFERENCES peaks(id) ON DELETE CASCADE,
    PRIMARY KEY (report_id, peak_id)
);

INSERT INTO districts (slug, name) VALUES
    ('alatau',    'Алатауский'),
    ('almaly',    'Алмалинский'),
    ('auezov',    'Ауэзовский'),
    ('bostandyk', 'Бостандыкский'),
    ('zhetysu',   'Жетысуский'),
    ('medeu',     'Медеуский'),
    ('nauryzbay', 'Наурызбайский'),
    ('turksib',   'Турксибский');

INSERT INTO peaks (name, height_m) VALUES
    ('Пик Талгар',               4979),
    ('Пик Комсомола',            4376),
    ('Пик Абая',                 4010),
    ('Большой Алматинский пик',  3681),
    ('Пик Фурманова',            3053);

-- стартовые наблюдения за последние дни, без автора
INSERT INTO reports (district_id, visibility, comment, created_at, updated_at) VALUES
    (4, 'yes',    'Пик Фурманова как на ладони',          now() - interval '3 days', now() - interval '3 days'),
    (6, 'yes',    'С Медеу видно даже ледники',           now() - interval '3 days', now() - interval '3 days'),
    (2, 'partly', 'Видно только БАП, остальное в дымке',  now() - interval '2 days', now() - interval '2 days'),
    (8, 'no',     'Смог, даже соседний дом в дымке',      now() - interval '2 days', now() - interval '2 days'),
    (7, 'yes',    'После дождя видно весь хребет',        now() - interval '1 day',  now() - interval '1 day'),
    (3, 'no',     NULL,                                   now() - interval '1 day',  now() - interval '1 day'),
    (1, 'partly', 'Талгар еле видно сквозь дымку',        now() - interval '1 day',  now() - interval '1 day'),
    (5, 'no',     'Утром вообще ничего не видно',         now() - interval '5 hours', now() - interval '5 hours');

INSERT INTO report_peaks (report_id, peak_id) VALUES
    (1, 5), (1, 4),
    (2, 1), (2, 2), (2, 3),
    (3, 4),
    (5, 1), (5, 4), (5, 5),
    (7, 1);
