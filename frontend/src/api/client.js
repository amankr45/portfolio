/**
 * Centralized Axios API Client
 *
 * Provides a single point for all API calls with:
 * - Base URL configuration from environment variables
 * - Request/response interceptors
 * - Consistent error handling
 * - Debug logging
 */

import axios from 'axios';

export const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';
const API_PREFIX = '';

const apiClient = axios.create({
  baseURL: `${API_BASE_URL}${API_PREFIX}`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

/**
 * Request interceptor
 * - Add auth token if available
 * - Log requests in development
 */
apiClient.interceptors.request.use(
  (config) => {
    if (import.meta.env.DEV) {
      console.debug(`[API] ${config.method.toUpperCase()} ${config.url}`);
    }

    // Add auth token if available
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    console.error('[API] Request error:', error);
    return Promise.reject(error);
  }
);

/**
 * Response interceptor
 * - Log responses
 * - Handle errors with consistent format
 * - Handle 401 (unauthorized) globally
 */
apiClient.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.debug(`[API] Response ${response.status} from ${response.config.url}`);
    }
    return response;
  },
  (error) => {
    const errorResponse = error.response?.data;
    const errorMessage =
      errorResponse?.error ||
      errorResponse?.detail ||
      error.message ||
      'Unknown error occurred';

    console.error('[API] Response error:', {
      status: error.response?.status,
      message: errorMessage,
      details: errorResponse?.details,
      fieldErrors: errorResponse?.field_errors,
    });

    // Handle 401 Unauthorized globally
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    // Return error with consistent format
    return Promise.reject({
      status: error.response?.status,
      message: errorMessage,
      details: errorResponse?.details || null,
      fieldErrors: errorResponse?.field_errors || null,
      originalError: error,
    });
  }
);

export default apiClient;
