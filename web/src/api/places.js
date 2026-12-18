import { request } from './client';

export const districtsApi = {
  list: () => request('/districts'),
  get: (slug) => request(`/districts/${slug}`),
  reports: (slug, params) => request(`/districts/${slug}/reports`, { params }),
};

export const peaksApi = {
  list: (params) => request('/peaks', { params }),
  get: (id) => request(`/peaks/${id}`),
  reports: (id, params) => request(`/peaks/${id}/reports`, { params }),
  create: (data) => request('/peaks', { method: 'POST', body: data }),
  update: (id, data) => request(`/peaks/${id}`, { method: 'PATCH', body: data }),
  remove: (id) => request(`/peaks/${id}`, { method: 'DELETE' }),
};

export const statsApi = {
  today: () => request('/today'),
};
