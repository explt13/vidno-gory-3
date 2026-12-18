import { request } from './client';

export const reportsApi = {
  list: (params) => request('/reports', { params }),
  get: (id) => request(`/reports/${id}`),
  create: (data) => request('/reports', { method: 'POST', body: data }),
  update: (id, data) => request(`/reports/${id}`, { method: 'PUT', body: data }),
  remove: (id) => request(`/reports/${id}`, { method: 'DELETE' }),
};
