import { env } from '../config/env.js';
import { REQUEST_TIMEOUT_MS } from '../api/constants.js';
import { ApiError } from './ApiError.js';
import { emitSessionExpired } from './sessionEvents.js';
import { clearSession, getAccessToken } from './tokenStorage.js';

async function parseBody(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError({
      status: response.status,
      code: 'INVALID_RESPONSE',
      message: 'Invalid server response',
    });
  }
}

/**
 * Shared HTTP client — only place that calls fetch against the backend.
 */
export async function apiClient(path, options = {}) {
  const { method = 'GET', body, skipAuth = false, headers = {} } = options;
  const token = skipAuth ? null : await getAccessToken();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const reqHeaders = {
    Accept: 'application/json',
    ...headers,
  };
  if (body !== undefined) {
    reqHeaders['Content-Type'] = 'application/json';
  }
  if (token) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${env.apiUrl}${path}`, {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err?.name === 'AbortError') {
      throw new ApiError({ status: 0, code: 'TIMEOUT', message: 'Request timed out' });
    }
    throw new ApiError({ status: 0, code: 'NETWORK_ERROR', message: 'Network request failed' });
  }
  clearTimeout(timer);

  const data = await parseBody(response);

  if (response.status === 401 && !skipAuth) {
    await clearSession();
    emitSessionExpired();
    throw new ApiError({
      status: 401,
      code: data?.error?.code || 'UNAUTHORIZED',
      message: data?.error?.message || 'Session expired',
    });
  }

  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      code: data?.error?.code || 'REQUEST_FAILED',
      message: data?.error?.message || 'Request failed',
    });
  }

  return data?.data !== undefined ? data.data : data;
}
