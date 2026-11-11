class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// express 4 сам не ловит ошибки из async-функций
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw new HttpError(400, 'id должен быть положительным целым числом');
  }
  return id;
}

// запрещает поля, которых нет в списке разрешённых
function onlyFields(body, allowed) {
  const extra = Object.keys(body).filter((k) => !allowed.includes(k));
  if (extra.length) {
    throw new HttpError(400, `лишние поля: ${extra.join(', ')}. Можно: ${allowed.join(', ')}`);
  }
}

module.exports = { HttpError, wrap, parseId, onlyFields };
