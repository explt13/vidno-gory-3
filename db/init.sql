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

-- район 1 — N наблюдений
CREATE TABLE reports (
    id          SERIAL PRIMARY KEY,
    district_id INT NOT NULL REFERENCES districts(id),
    visibility  VARCHAR(10) NOT NULL CHECK (visibility IN ('yes', 'partly', 'no')),
    comment     VARCHAR(280),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX reports_created_at_idx ON reports (created_at);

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

INSERT INTO reports (district_id, visibility, comment) VALUES
    (4, 'yes',    'Пик Фурманова как на ладони'),
    (6, 'yes',    'С Медеу видно даже ледники'),
    (2, 'partly', 'Видно только БАП, остальное в дымке'),
    (8, 'no',     'Смог, даже соседний дом в дымке'),
    (7, 'yes',    'После дождя видно весь хребет'),
    (3, 'no',     NULL);

INSERT INTO report_peaks (report_id, peak_id) VALUES
    (1, 5), (1, 4),
    (2, 1), (2, 2), (2, 3),
    (3, 4),
    (5, 1), (5, 4), (5, 5);
