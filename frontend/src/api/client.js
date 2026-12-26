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

export const API_BASE_URL = import.meta.env?.VITE_BACKEND_URL || 'http://localhost:8000';
const API_PREFIX = '';
const DEFAULT_TIMEOUT = 10000;

const serializeParams = (params) => {
  if (!params) {
    return '';
  }

  if (params instanceof URLSearchParams) {
    return params.toString();
  }

  if (typeof params !== 'object') {
    return '';
  }

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined) {
      continue;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== null && item !== undefined) {
          searchParams.append(key, String(item));
        }
      }
    } else {
      searchParams.append(key, String(value));
    }
  }
  return searchParams.toString();
};

const buildUrl = (url, params) => {
  let fullUrl;
  if (/^https?:\/\//i.test(url)) {
    fullUrl = url;
  } else {
    const base = `${API_BASE_URL}${API_PREFIX}`.replace(/\/+$/, '');
    const path = url.startsWith('/') ? url : `/${url}`;
    fullUrl = `${base}${path}`;
  }

  const queryString = serializeParams(params);
  if (!queryString) {
    return fullUrl;
  }

  const hashIndex = fullUrl.indexOf('#');
  const baseWithoutHash = hashIndex === -1 ? fullUrl : fullUrl.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : fullUrl.slice(hashIndex);
  const separator = baseWithoutHash.includes('?')
    ? baseWithoutHash.endsWith('?') || baseWithoutHash.endsWith('&')
      ? ''
      : '&'
    : '?';

  return `${baseWithoutHash}${separator}${queryString}${hash}`;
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

  if (import.meta.env?.DEV) {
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
      const details = parsedData && typeof parsedData === 'object' ? parsedData.details || null : null;
      const fieldErrors =
        parsedData && typeof parsedData === 'object' ? parsedData.field_errors || null : null;

      console.error('[API] Response error:', {
        status: response.status,
        message: errorMessage,
        details: parsedData && typeof parsedData === 'object' ? parsedData.details : undefined,
        fieldErrors:
          parsedData && typeof parsedData === 'object' ? parsedData.field_errors : undefined,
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
        fieldErrors,
        originalError,
      });
    }

    if (import.meta.env?.DEV) {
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
      details: undefined,
      fieldErrors: undefined,
    });

    return Promise.reject({
      status: undefined,
      message: errorMessage,
      details: null,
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
