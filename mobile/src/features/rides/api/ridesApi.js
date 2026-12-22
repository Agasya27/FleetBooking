// GET /api/rides
// POST /api/rides
// GET /api/rides/:id
// POST /api/rides/:id/accept
// PATCH /api/rides/:id/status
// POST /api/rides/:id/cancel
import { ENDPOINTS } from '../../../api/endpoints.js';
import { apiClient } from '../../../shared/apiClient.js';

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '') return;
    qs.set(key, String(value));
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const ridesApi = {
  list(params) {
    return apiClient(`${ENDPOINTS.RIDES.LIST}${buildQuery(params)}`);
  },
  create(payload) {
    return apiClient(ENDPOINTS.RIDES.CREATE, { method: 'POST', body: payload });
  },
  getById(id) {
    return apiClient(ENDPOINTS.RIDES.BY_ID(id));
  },
  accept(id) {
    return apiClient(ENDPOINTS.RIDES.ACCEPT(id), { method: 'POST' });
  },
  updateStatus(id, status) {
    return apiClient(ENDPOINTS.RIDES.STATUS(id), {
      method: 'PATCH',
      body: { status },
    });
  },
  cancel(id) {
    return apiClient(ENDPOINTS.RIDES.CANCEL(id), { method: 'POST' });
  },
};
