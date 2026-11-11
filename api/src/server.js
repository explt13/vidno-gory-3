const express = require('express');
const { sequelize } = require('./models');
const { HttpError } = require('./helpers');

const app = express();
app.use(express.json());

app.use('/districts', require('./routes/districts'));
app.use('/peaks', require('./routes/peaks'));
app.use('/reports', require('./routes/reports'));
app.use('/', require('./routes/stats'));

app.use((req, res) => {
  res.status(404).json({ error: `нет такого эндпоинта: ${req.method} ${req.path}` });
});

app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'кривой JSON в теле запроса' });
  }
  console.error(err);
  res.status(500).json({ error: 'ошибка на сервере' });
});

const PORT = Number(process.env.PORT) || 3000;
const server = app.listen(PORT, () => {
  console.log(`api запущен на порту ${PORT}`);
});

process.on('SIGTERM', () => {
  server.close(() => sequelize.close().then(() => process.exit(0)));
});
