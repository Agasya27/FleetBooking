// POST /api/auth/login
import { ENDPOINTS } from '../../../api/endpoints.js';
import { apiClient } from '../../../shared/apiClient.js';

export const authApi = {
  login(email, password) {
    return apiClient(ENDPOINTS.AUTH.LOGIN, {
      method: 'POST',
      skipAuth: true,
      body: { email, password },
    });
  },
};
