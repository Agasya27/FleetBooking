export class ApiError extends Error {
  constructor({ status, code, message, errors }) {
    super(message || 'Request failed');
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export function formatApiErrorMessage(error, fallback = 'Something went wrong') {
  if (!error) return fallback;
  if (error.status === 0) return 'Network request failed. Check your connection.';
  if (error.message) return error.message;
  return fallback;
}
