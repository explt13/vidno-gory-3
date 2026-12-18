// единая точка для запросов к API: адрес, токен, разбор ошибок

const TOKEN_KEY = 'vg_token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// params превращаются в query string, пустые значения пропускаются
function buildUrl(path, params) {
  const url = new URL(`/api${path}`, window.location.origin);
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });
  return url.pathname + url.search;
}

export async function request(path, { method = 'GET', params, body } = {}) {
  const headers = {};
  const token = tokenStorage.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(buildUrl(path, params), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'нет связи с сервером');
  }

  // токен истёк или сессию закрыли: забываем его и сообщаем AuthContext
  if (res.status === 401 && token) {
    tokenStorage.clear();
    window.dispatchEvent(new Event('auth:expired'));
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error || `ошибка ${res.status}`);
  return data;
}
