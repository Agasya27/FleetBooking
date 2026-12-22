/**
 * Catalogue of Express backend paths.
 * Screens never hardcode these — only feature API modules import ENDPOINTS.
 */
export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/auth/login',
  },
  RIDES: {
    LIST: '/api/rides',
    CREATE: '/api/rides',
    BY_ID: (id) => `/api/rides/${id}`,
    ACCEPT: (id) => `/api/rides/${id}/accept`,
    STATUS: (id) => `/api/rides/${id}/status`,
    CANCEL: (id) => `/api/rides/${id}/cancel`,
  },
  ADMIN: {
    METRICS: '/api/admin/metrics',
  },
};
