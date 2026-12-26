/**
 * Client-side Auth Token Helper & Session Expiry Event Bus
 *
 * Note: Client-side JWT `exp` decoding is strictly a UX optimization to avoid
 * mounting protected views with stale tokens. The backend remains the sole
 * authority for cryptographic signature and token validation.
 */

export const AUTH_TOKEN_KEY = 'auth_token';
export const DEFAULT_ADMIN_PATH = '/admin/projects';
export const SESSION_EXPIRED_DEBOUNCE_MS = 1000;

const sessionExpiredListeners = new Set();
let lastSessionExpiredAt = 0;

export const getAuthToken = () => {
  if (typeof localStorage === 'undefined') {
    return null;
  }
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setAuthToken = (token) => {
  lastSessionExpiredAt = 0;
  if (typeof localStorage === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
};

export const clearAuthToken = () => {
  if (typeof localStorage === 'undefined') {
    return;
  }
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage access errors
  }
};

const decodeBase64Url = (input) => {
  if (typeof input !== 'string' || !input) {
    return null;
  }
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const paddingLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(paddingLength);

  if (typeof atob === 'function') {
    const binary = atob(padded);
    if (typeof TextDecoder === 'function') {
      const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      return new TextDecoder().decode(bytes);
    }
    return binary;
  }

  return null;
};

export const decodeJwtPayload = (token) => {
  if (typeof token !== 'string') {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) {
    return null;
  }

  try {
    const decoded = decodeBase64Url(parts[1]);
    if (!decoded) {
      return null;
    }
    const payload = JSON.parse(decoded);
    return payload && typeof payload === 'object' && !Array.isArray(payload)
      ? payload
      : null;
  } catch {
    return null;
  }
};

export const isTokenExpired = (token, nowMs = Date.now()) => {
  if (typeof token !== 'string' || !token.trim()) {
    return true;
  }
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
    return true;
  }
  return nowMs >= payload.exp * 1000;
};

export const getAuthStatus = (nowMs = Date.now()) => {
  const token = getAuthToken();
  if (!token) {
    return { authenticated: false, expired: false, token: null };
  }
  if (isTokenExpired(token, nowMs)) {
    return { authenticated: false, expired: true, token };
  }
  return { authenticated: true, expired: false, token };
};

export const hasValidAuthToken = (nowMs = Date.now()) =>
  getAuthStatus(nowMs).authenticated;

export const subscribeSessionExpired = (listener) => {
  if (typeof listener !== 'function') {
    return () => {};
  }
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
};

export const emitSessionExpired = (
  payload = { reason: 'expired' },
  nowMs = Date.now()
) => {
  if (
    lastSessionExpiredAt > 0 &&
    nowMs - lastSessionExpiredAt < SESSION_EXPIRED_DEBOUNCE_MS
  ) {
    return false;
  }
  lastSessionExpiredAt = nowMs;

  const eventPayload = {
    reason: payload?.reason || 'expired',
  };

  for (const listener of Array.from(sessionExpiredListeners)) {
    try {
      listener(eventPayload);
    } catch {
      // Keep notifying other subscribers if one throws
    }
  }

  return true;
};

export const resetSessionExpiredDebounce = () => {
  lastSessionExpiredAt = 0;
};

/**
 * Validate a post-login redirect target so it can only point to a same-origin
 * `/admin` or `/admin/*` path. Never allows external URLs or protocol-relative redirects.
 */
export const getSafeAdminReturnPath = (from, fallback = DEFAULT_ADMIN_PATH) => {
  let candidate = '';

  if (typeof from === 'string') {
    candidate = from.trim();
  } else if (from && typeof from === 'object') {
    const pathname = typeof from.pathname === 'string' ? from.pathname : '';
    const search = typeof from.search === 'string' ? from.search : '';
    const hash = typeof from.hash === 'string' ? from.hash : '';
    candidate = `${pathname}${search}${hash}`.trim();
  }

  if (
    !candidate ||
    !candidate.startsWith('/') ||
    candidate.startsWith('//') ||
    candidate.includes('\\')
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(candidate, 'http://localhost');
    if (parsed.origin !== 'http://localhost') {
      return fallback;
    }
    if (parsed.pathname !== '/admin' && !parsed.pathname.startsWith('/admin/')) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
};
