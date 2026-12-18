import { request } from './client';

export const authApi = {
  register: (data) => request('/auth/register', { method: 'POST', body: data }),
  login: (login, password) => request('/auth/login', { method: 'POST', body: { login, password } }),
  logout: () => request('/auth/logout', { method: 'POST' }),
};

export const meApi = {
  get: () => request('/me'),
  update: (data) => request('/me', { method: 'PATCH', body: data }),
  changePassword: (currentPassword, newPassword) =>
    request('/me/password', { method: 'PUT', body: { current_password: currentPassword, new_password: newPassword } }),
  remove: (password) => request('/me', { method: 'DELETE', body: { password } }),
  reports: (params) => request('/me/reports', { params }),
};
