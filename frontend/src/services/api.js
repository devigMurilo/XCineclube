const RAW_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

const ACCESS_TOKEN_KEY = 'xcineclube_access';
const REFRESH_TOKEN_KEY = 'xcineclube_refresh';

let onAuthFailureHandler = null;
let refreshPromise = null;

export function setOnAuthFailure(handler) {
  onAuthFailureHandler = handler;
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens({ access, refresh }) {
  if (access) {
    localStorage.setItem(ACCESS_TOKEN_KEY, access);
  }
  if (refresh) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
  }
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(status, message, fieldErrors = {}, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.data = data;
  }
}

export function getFieldError(fieldErrors, field) {
  if (!fieldErrors || !fieldErrors[field]) return [];
  const val = fieldErrors[field];
  return Array.isArray(val) ? val : [String(val)];
}

function normalizeFieldErrors(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {};
  }

  const fieldErrors = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === 'detail' || key === 'non_field_errors') continue;
    if (Array.isArray(value)) {
      fieldErrors[key] = value.map((item) => String(item));
    } else if (typeof value === 'string') {
      fieldErrors[key] = [value];
    } else if (value && typeof value === 'object') {
      fieldErrors[key] = [JSON.stringify(value)];
    }
  }
  return fieldErrors;
}

export function parseApiError(status, data) {
  const fieldErrors = normalizeFieldErrors(data);

  if (status === 400) {
    let message = 'Verifique os dados informados.';
    if (data?.detail) {
      message = Array.isArray(data.detail) ? data.detail.join(' ') : String(data.detail);
    } else if (Array.isArray(data?.non_field_errors) && data.non_field_errors.length > 0) {
      message = data.non_field_errors.map(String).join(' ');
    } else if (typeof data === 'string' && data.trim()) {
      message = data;
    }
    return new ApiError(status, message, fieldErrors, data);
  }

  if (status === 401) {
    const message = data?.detail
      ? String(data.detail)
      : 'Sessão expirada. Faça login novamente.';
    return new ApiError(status, message, fieldErrors, data);
  }

  if (status === 403) {
    return new ApiError(status, 'Você não tem permissão para esta ação.', fieldErrors, data);
  }

  if (status === 404) {
    return new ApiError(status, 'Não encontrado.', fieldErrors, data);
  }

  const fallback = data?.detail
    ? String(data.detail)
    : 'Ocorreu um erro ao comunicar com o servidor.';
  return new ApiError(status, fallback, fieldErrors, data);
}

function buildUrl(path, params) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`, window.location.origin);

  if (params && typeof params === 'object') {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') continue;
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

async function parseResponseBody(response) {
  if (response.status === 204 || response.status === 205) {
    return null;
  }
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json().catch(() => null);
  }
  const text = await response.text().catch(() => '');
  return text || null;
}

async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  const refresh = getRefreshToken();
  if (!refresh) {
    return null;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(buildUrl('/auth/renovar/'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh }),
      });

      if (!response.ok) {
        return null;
      }

      const data = await parseResponseBody(response);
      if (data?.access) {
        setTokens({ access: data.access, refresh: data.refresh });
        return data.access;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function request(path, options = {}) {
  const {
    method = 'GET',
    body,
    params,
    headers: customHeaders = {},
    auth = true,
    skipAuthRefresh = false,
    _retried = false,
  } = options;

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers = { ...customHeaders };

  if (body !== undefined && body !== null && !isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let fetchBody;
  if (body !== undefined && body !== null) {
    fetchBody = isFormData || typeof body === 'string' ? body : JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildUrl(path, params), {
      method,
      headers,
      body: fetchBody,
    });
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor. Verifique sua conexão.');
  }

  if (response.status === 401 && auth && !skipAuthRefresh && !_retried) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return request(path, {
        ...options,
        _retried: true,
      });
    }

    clearTokens();
    if (typeof onAuthFailureHandler === 'function') {
      onAuthFailureHandler();
    }
    const errData = await parseResponseBody(response);
    throw parseApiError(401, errData);
  }

  const data = await parseResponseBody(response);

  if (!response.ok) {
    throw parseApiError(response.status, data);
  }

  return data;
}

export const api = {
  request,
  get: (path, options = {}) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) => request(path, { ...options, method: 'POST', body }),
  patch: (path, body, options = {}) => request(path, { ...options, method: 'PATCH', body }),
  put: (path, body, options = {}) => request(path, { ...options, method: 'PUT', body }),
  delete: (path, options = {}) => request(path, { ...options, method: 'DELETE' }),
};

export default api;
