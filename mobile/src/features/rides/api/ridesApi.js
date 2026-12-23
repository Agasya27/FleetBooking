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
  /**
   * Returns { items, page, limit, total, totalPages }
   */
  async list(params) {
    const data = await apiClient(`${ENDPOINTS.RIDES.LIST}${buildQuery(params)}`);
    // Back-compat if an older server returned a bare array
    if (Array.isArray(data)) {
      return {
        items: data,
        page: 1,
        limit: data.length,
        total: data.length,
        totalPages: 1,
      };
    }
    return data;
  },
  /** idempotencyKey makes retries / double-taps resolve to the same ride on the server. */
  create(payload, idempotencyKey) {
    return apiClient(ENDPOINTS.RIDES.CREATE, {
      method: 'POST',
      body: payload,
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
    });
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
