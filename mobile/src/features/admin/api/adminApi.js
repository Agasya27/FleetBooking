// GET /api/admin/metrics
import { ENDPOINTS } from '../../../api/endpoints.js';
import { apiClient } from '../../../shared/apiClient.js';

export const adminApi = {
  getMetrics() {
    return apiClient(ENDPOINTS.ADMIN.METRICS);
  },
};
