/**
 * Centralized Fetch API Client
 *
 * Provides a single point for all API calls with:
 * - Base URL configuration from environment variables
 * - Request timeout via AbortController (default 10000 ms)
 * - Optional Bearer token auth header from localStorage
 * - Consistent response shape ({ data, status, headers })
 * - Consistent error handling and 401 unauthorized handling
 * - Development debug logging
 */

export const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';
const API_PREFIX = '';
const DEFAULT_TIMEOUT = 10000;

const buildUrl = (url, params) => {
  const baseUrl = /^https?:\/\//i.test(url)
    ? url
    : `${`${API_BASE_URL}${API_PREFIX}`.replace(/\/+$/, '')}${
        url.startsWith('/') ? url : `/${url}`
      }`;

  if (!params || typeof params !== 'object') {
    return baseUrl;
  }

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  }
  const query = searchParams.toString();
  if (!query) {
    return baseUrl;
  }
  return `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}${query}`;
};

const LOCATION_PREFIXES = new Set(['body', 'query', 'path', 'header', 'cookie']);

const extractValidationItems = (errorResponse) => {
  if (!errorResponse || typeof errorResponse !== 'object') {
    return null;
  }
  if (Array.isArray(errorResponse.detail)) {
    return errorResponse.detail;
  }
  if (Array.isArray(errorResponse.details)) {
    return errorResponse.details;
  }
  return null;
};

const extractFieldErrorsMap = (errorResponse, validationItems) => {
  const fieldErrors = {};

  if (errorResponse && typeof errorResponse === 'object' && errorResponse.field_errors && typeof errorResponse.field_errors === 'object') {
    for (const [key, value] of Object.entries(errorResponse.field_errors)) {
      if (key && typeof value === 'string' && value) {
        fieldErrors[key] = value;
      }
    }
  }

  if (Array.isArray(validationItems)) {
    for (const item of validationItems) {
      if (!item || typeof item !== 'object') continue;
      const loc = Array.isArray(item.loc) ? [...item.loc] : [];
      if (loc.length > 1 && LOCATION_PREFIXES.has(loc[0])) {
        loc.shift();
      } else if (loc.length === 1 && LOCATION_PREFIXES.has(loc[0])) {
        continue;
      }
      const fieldName = loc.map(String).join('.');
      if (fieldName && !fieldErrors[fieldName] && item.msg) {
        fieldErrors[fieldName] = String(item.msg).replace(/^Value error,\s*/i, '');
      }
    }
  }

  return Object.keys(fieldErrors).length > 0 ? fieldErrors : null;
};

const extractErrorMessage = (errorResponse, fallbackMessage) => {
  if (errorResponse && typeof errorResponse === 'object') {
    if (typeof errorResponse.error === 'string' && errorResponse.error) {
      return errorResponse.error;
    }
    if (typeof errorResponse.detail === 'string' && errorResponse.detail) {
      return errorResponse.detail;
    }
    if (Array.isArray(errorResponse.detail) && errorResponse.detail.length > 0) {
      const messages = errorResponse.detail
        .map((item) => (typeof item === 'string' ? item : item?.msg))
        .filter(Boolean);
      if (messages.length > 0) {
        return messages.join(', ');
      }
    }
  }
  return fallbackMessage || 'Unknown error occurred';
};

const parseResponseBody = async (response) => {
  if (response.status === 204 || response.status === 205) {
    return null;
  }

  const contentType = response.headers?.get?.('content-type') || '';
  const text = await response.text();
  if (!text) {
    return null;
  }

  if (contentType.includes('application/json')) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const normalizeHeaders = (customHeaders, isFormData) => {
  const headers = {};

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  if (customHeaders) {
    for (const [key, value] of Object.entries(customHeaders)) {
      if (isFormData && key.toLowerCase() === 'content-type') {
        continue;
      }
      if (value !== undefined) {
        headers[key] = value;
      }
    }
  }

  // Add auth token if available
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('auth_token') : null;
  if (token && !Object.keys(headers).some((k) => k.toLowerCase() === 'authorization')) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
};

const request = async (method, url, data, config = {}) => {
  const upperMethod = method.toUpperCase();
  const fullUrl = buildUrl(url, config.params);
  const timeout = config.timeout ?? DEFAULT_TIMEOUT;
  const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
  const headers = normalizeHeaders(config.headers, isFormData);

  if (import.meta.env.DEV) {
    console.debug(`[API] ${upperMethod} ${url}`);
  }

  const controller = new AbortController();
  let timedOut = false;

  const externalSignal = config.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timeoutId =
    timeout > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeout)
      : null;

  const fetchOptions = {
    method: upperMethod,
    headers,
    signal: controller.signal,
  };

  if (data !== undefined && upperMethod !== 'GET' && upperMethod !== 'HEAD') {
    fetchOptions.body = isFormData ? data : typeof data === 'string' ? data : JSON.stringify(data);
  }

  try {
    const response = await fetch(fullUrl, fetchOptions);
    const parsedData = await parseResponseBody(response);

    if (!response.ok) {
      const errorMessage = extractErrorMessage(
        parsedData,
        response.statusText || `Request failed with status code ${response.status}`
      );
      const validationItems = extractValidationItems(parsedData);
      const details =
        parsedData && typeof parsedData === 'object'
          ? parsedData.details ?? parsedData.detail ?? null
          : null;
      const fieldErrors = extractFieldErrorsMap(parsedData, validationItems);

      console.error('[API] Response error:', {
        status: response.status,
        message: errorMessage,
        details,
        fieldErrors,
      });

      // Handle 401 Unauthorized globally
      if (response.status === 401) {
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem('auth_token');
        }
        if (
          typeof window !== 'undefined' &&
          window.location &&
          window.location.pathname !== '/login'
        ) {
          window.location.href = '/login';
        }
      }

      const originalError = new Error(errorMessage);
      originalError.status = response.status;
      originalError.response = {
        status: response.status,
        data: parsedData,
        headers: response.headers,
      };

      return Promise.reject({
        status: response.status,
        message: errorMessage,
        details,
        detail: parsedData && typeof parsedData === 'object' ? parsedData.detail ?? null : null,
        validationErrors: validationItems,
        fieldErrors,
        originalError,
      });
    }

    if (import.meta.env.DEV) {
      console.debug(`[API] Response ${response.status} from ${url}`);
    }

    return {
      data: parsedData,
      status: response.status,
      headers: response.headers,
    };
  } catch (error) {
    const errorMessage = timedOut
      ? `timeout of ${timeout}ms exceeded`
      : error?.message || 'Unknown error occurred';

    console.error('[API] Response error:', {
      status: undefined,
      message: errorMessage,
      details: null,
      fieldErrors: null,
    });

    return Promise.reject({
      status: undefined,
      message: errorMessage,
      details: null,
      detail: null,
      validationErrors: null,
      fieldErrors: null,
      originalError: error,
    });
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
};

const apiClient = {
  get: (url, config) => request('GET', url, undefined, config),
  post: (url, data, config) => request('POST', url, data, config),
  put: (url, data, config) => request('PUT', url, data, config),
  patch: (url, data, config) => request('PATCH', url, data, config),
  delete: (url, config) => request('DELETE', url, undefined, config),
};

export default apiClient;
