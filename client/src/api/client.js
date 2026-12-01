const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status = 500, errors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = Array.isArray(errors) ? errors : [];
  }
}

function buildQuery(params) {
  if (!params) return '';
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      searchParams.set(key, String(val));
    }
  });
  const str = searchParams.toString();
  return str ? `?${str}` : '';
}

export async function request(path, { method = 'GET', body, params, signal } = {}) {
  const url = `${BASE_URL}${path}${buildQuery(params)}`;
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Network error. Please check your connection.', 0);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(response.statusText || 'Unexpected server response', response.status);
  }

  if (!response.ok || payload?.success === false) {
    throw new ApiError(
      payload?.message || 'Request failed',
      response.status,
      payload?.errors || []
    );
  }

  return {
    data: payload?.data,
    meta: payload?.meta ?? null,
  };
}

export const apiGet = (path, params, options = {}) =>
  request(path, { method: 'GET', params, ...options });

export const apiPost = (path, body, options = {}) =>
  request(path, { method: 'POST', body, ...options });

export const apiPut = (path, body, options = {}) =>
  request(path, { method: 'PUT', body, ...options });

export const apiPatch = (path, body, options = {}) =>
  request(path, { method: 'PATCH', body, ...options });
