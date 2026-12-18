class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// express 4 сам не ловит ошибки из async-функций
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

function parseId(raw, name = 'id') {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw new HttpError(400, `${name} должен быть положительным целым числом`);
  }
  return id;
}

// запрещает поля, которых нет в списке разрешённых
function onlyFields(body, allowed) {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new HttpError(400, 'тело запроса должно быть JSON-объектом');
  }
  const extra = Object.keys(body).filter((k) => !allowed.includes(k));
  if (extra.length) {
    throw new HttpError(400, `лишние поля: ${extra.join(', ')}. Можно: ${allowed.join(', ')}`);
  }
}

// page и limit из query, общие для всех списков
function parsePaging(query, defaultLimit = 10) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? defaultLimit : Number(query.limit);
  if (!Number.isInteger(page) || page < 1) throw new HttpError(400, 'page: целое число от 1');
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new HttpError(400, 'limit: целое число от 1 до 50');
  return { page, limit, offset: (page - 1) * limit };
}

function pageJson(items, count, { page, limit }) {
  return { items, page, limit, total: count, pages: Math.ceil(count / limit) };
}

module.exports = { HttpError, wrap, parseId, onlyFields, parsePaging, pageJson };
