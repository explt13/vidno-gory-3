const express = require('express');
const { sequelize } = require('./models');
const { HttpError } = require('./helpers');
const { loadUser } = require('./auth');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));

const api = express.Router();
api.use(loadUser);
api.use('/auth', require('./routes/auth'));
api.use('/me', require('./routes/me'));
api.use('/districts', require('./routes/districts'));
api.use('/peaks', require('./routes/peaks'));
api.use('/reports', require('./routes/reports'));
api.use('/', require('./routes/stats'));
app.use('/api', api);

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
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'слишком большое тело запроса' });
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
