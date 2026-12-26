import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import apiClient, { API_BASE_URL } from './client.js';

const createJsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

describe('apiClient', () => {
  const originalFetch = globalThis.fetch;
  const originalConsoleError = console.error;
  const originalLocalStorage = globalThis.localStorage;

  beforeEach(() => {
    globalThis.localStorage = undefined;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
    globalThis.localStorage = originalLocalStorage;
  });

  it('sends PATCH requests via apiClient.patch with JSON payload', async () => {
    let capturedUrl;
    let capturedOptions;

    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedOptions = options;
      return createJsonResponse({ id: 42, title: 'Updated Project' });
    };

    const result = await apiClient.patch('/projects/42', {
      title: 'Updated Project',
    });

    assert.equal(capturedUrl, `${API_BASE_URL}/projects/42`);
    assert.equal(capturedOptions.method, 'PATCH');
    assert.equal(capturedOptions.headers['Content-Type'], 'application/json');
    assert.equal(
      capturedOptions.body,
      JSON.stringify({ title: 'Updated Project' })
    );
    assert.equal(result.status, 200);
    assert.deepEqual(result.data, { id: 42, title: 'Updated Project' });
  });

  it('serializes config.params and skips null or undefined entries', async () => {
    const requestedUrls = [];

    globalThis.fetch = async (url) => {
      requestedUrls.push(url);
      return createJsonResponse({ files: [] });
    };

    await apiClient.get('/upload', { params: undefined });
    await apiClient.get('/upload', { params: {} });
    await apiClient.get('/upload', {
      params: { folder: 'projects', empty: undefined, nil: null },
    });
    await apiClient.delete('/upload', {
      params: { file_path: 'uploads/projects/demo.png' },
    });

    assert.deepEqual(requestedUrls, [
      `${API_BASE_URL}/upload`,
      `${API_BASE_URL}/upload`,
      `${API_BASE_URL}/upload?folder=projects`,
      `${API_BASE_URL}/upload?file_path=uploads%2Fprojects%2Fdemo.png`,
    ]);
  });

  it('supports URLSearchParams and merges with existing query parameters', async () => {
    const requestedUrls = [];

    globalThis.fetch = async (url) => {
      requestedUrls.push(url);
      return createJsonResponse({ ok: true });
    };

    const searchParams = new URLSearchParams({ folder: 'certificates' });
    await apiClient.get('/upload', { params: searchParams });
    await apiClient.get('/upload?sort=desc', {
      params: { folder: 'projects', limit: 10 },
    });
    await apiClient.get('https://example.com/upload?existing=1', {
      params: new URLSearchParams({ folder: 'temp' }),
    });

    assert.deepEqual(requestedUrls, [
      `${API_BASE_URL}/upload?folder=certificates`,
      `${API_BASE_URL}/upload?sort=desc&folder=projects&limit=10`,
      'https://example.com/upload?existing=1&folder=temp',
    ]);
  });

  it('serializes config.params on FormData POST while stripping Content-Type', async () => {
    let capturedUrl;
    let capturedOptions;

    globalThis.fetch = async (url, options) => {
      capturedUrl = url;
      capturedOptions = options;
      return createJsonResponse({ file_path: 'uploads/projects/test.png' }, 201);
    };

    const formData = new FormData();
    formData.append('file', new Blob(['hello'], { type: 'text/plain' }), 'test.txt');

    const result = await apiClient.post('/upload', formData, {
      params: { folder: 'projects' },
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    assert.equal(capturedUrl, `${API_BASE_URL}/upload?folder=projects`);
    assert.equal(capturedOptions.method, 'POST');
    assert.equal(capturedOptions.body, formData);
    assert.equal(capturedOptions.headers['Content-Type'], undefined);
    assert.equal(result.status, 201);
  });

  it('rejects cleanly on network failure without throwing ReferenceError', async () => {
    const networkError = new TypeError('Failed to fetch');
    const loggedErrors = [];

    console.error = (...args) => {
      loggedErrors.push(args);
    };
    globalThis.fetch = async () => {
      throw networkError;
    };

    await assert.rejects(
      () => apiClient.get('/portfolio'),
      (err) => {
        assert.equal(err.status, undefined);
        assert.equal(err.message, 'Failed to fetch');
        assert.equal(err.details, null);
        assert.equal(err.fieldErrors, null);
        assert.equal(err.originalError, networkError);
        return true;
      }
    );

    assert.equal(loggedErrors.length, 1);
    assert.deepEqual(loggedErrors[0][1], {
      status: undefined,
      message: 'Failed to fetch',
      details: null,
      fieldErrors: null,
    });
  });

  it('rejects with timeout message when AbortController aborts on timeout', async () => {
    const loggedErrors = [];

    console.error = (...args) => {
      loggedErrors.push(args);
    };
    globalThis.fetch = (_url, options) =>
      new Promise((_resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          const abortError = new Error('The operation was aborted.');
          abortError.name = 'AbortError';
          reject(abortError);
        });
      });

    await assert.rejects(
      () => apiClient.get('/portfolio', { timeout: 25 }),
      (err) => {
        assert.equal(err.status, undefined);
        assert.equal(err.message, 'timeout of 25ms exceeded');
        assert.equal(err.details, null);
        assert.equal(err.fieldErrors, null);
        assert.equal(err.originalError.name, 'AbortError');
        return true;
      }
    );

    assert.equal(loggedErrors.length, 1);
    assert.deepEqual(loggedErrors[0][1], {
      status: undefined,
      message: 'timeout of 25ms exceeded',
      details: null,
      fieldErrors: null,
    });
  });

  it('preserves Bearer auth header and 204 No Content response handling', async () => {
    let capturedHeaders;

    globalThis.localStorage = {
      getItem: (key) => (key === 'auth_token' ? 'secret-token' : null),
    };
    globalThis.fetch = async (_url, options) => {
      capturedHeaders = options.headers;
      return new Response(null, { status: 204 });
    };

    const result = await apiClient.delete('/upload', {
      params: { file_path: 'uploads/temp/a.png' },
    });

    assert.equal(capturedHeaders.Authorization, 'Bearer secret-token');
    assert.equal(result.status, 204);
    assert.equal(result.data, null);
  });
});
