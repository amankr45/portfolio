import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import apiClient, { API_BASE_URL } from './client.js';

const createJsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  statusText: status === 200 ? 'OK' : 'Error',
  headers: new Headers({ 'content-type': 'application/json' }),
  text: async () => (body === null || body === undefined ? '' : JSON.stringify(body)),
});

describe('apiClient', () => {
  const originalFetch = globalThis.fetch;
  const originalLocalStorage = globalThis.localStorage;
  let calls;

  beforeEach(() => {
    calls = [];
    globalThis.fetch = async (url, options) => {
      calls.push({ url, options });
      return createJsonResponse({ ok: true });
    };
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalLocalStorage === undefined) {
      delete globalThis.localStorage;
    } else {
      globalThis.localStorage = originalLocalStorage;
    }
  });

  it('sends PATCH requests with JSON body, auth header, and returns consistent response shape', async () => {
    globalThis.localStorage = {
      getItem: (key) => (key === 'auth_token' ? 'secret-jwt' : null),
      removeItem: () => {},
    };

    const payload = { title: 'Updated Project', featured: true };
    const result = await apiClient.patch('/projects/42', payload);

    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, `${API_BASE_URL}/projects/42`);
    assert.equal(calls[0].options.method, 'PATCH');
    assert.equal(calls[0].options.headers['Content-Type'], 'application/json');
    assert.equal(calls[0].options.headers.Authorization, 'Bearer secret-jwt');
    assert.equal(calls[0].options.body, JSON.stringify(payload));
    assert.deepEqual(result.data, { ok: true });
    assert.equal(result.status, 200);
    assert.ok(result.headers instanceof Headers);
  });

  it('serializes config.params on GET requests and omits null/undefined entries', async () => {
    await apiClient.get('/upload', {
      params: { folder: 'projects', ignoredNull: null, ignoredUndefined: undefined, page: 2 },
    });

    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, `${API_BASE_URL}/upload?folder=projects&page=2`);
    assert.equal(calls[0].options.method, 'GET');
    assert.equal(calls[0].options.body, undefined);
  });

  it('omits query string when config.params is undefined or only contains empty values', async () => {
    await apiClient.get('/upload', { params: undefined });
    await apiClient.get('/upload', { params: { folder: undefined, tag: null } });

    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, `${API_BASE_URL}/upload`);
    assert.equal(calls[1].url, `${API_BASE_URL}/upload`);
  });

  it('supports URLSearchParams instances in config.params', async () => {
    const params = new URLSearchParams();
    params.append('folder', 'certificates');
    params.append('limit', '10');

    await apiClient.get('/upload', { params });

    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, `${API_BASE_URL}/upload?folder=certificates&limit=10`);
  });

  it('preserves existing query strings with & and keeps hash fragments', async () => {
    await apiClient.get('/upload?sort=newest', { params: { folder: 'projects' } });
    await apiClient.get('https://example.com/api/items?active=true#top', {
      params: { page: 3 },
    });

    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, `${API_BASE_URL}/upload?sort=newest&folder=projects`);
    assert.equal(calls[1].url, 'https://example.com/api/items?active=true&page=3#top');
  });

  it('serializes config.params on POST FormData uploads while preserving multipart boundary', async () => {
    const formData = new FormData();
    formData.append('file', new Blob(['hello'], { type: 'text/plain' }), 'hello.txt');

    await apiClient.post('/upload', formData, {
      params: { folder: 'projects' },
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, `${API_BASE_URL}/upload?folder=projects`);
    assert.equal(calls[0].options.method, 'POST');
    assert.equal(calls[0].options.body, formData);
    assert.equal(calls[0].options.headers['Content-Type'], undefined);
  });

  it('serializes config.params on DELETE requests with proper URL encoding', async () => {
    await apiClient.delete('/upload', {
      params: { file_path: 'projects/hero image.png' },
    });

    assert.equal(calls.length, 1);
    assert.equal(
      calls[0].url,
      `${API_BASE_URL}/upload?file_path=projects%2Fhero+image.png`
    );
    assert.equal(calls[0].options.method, 'DELETE');
    assert.equal(calls[0].options.body, undefined);
  });

  it('preserves existing GET, POST, PUT, and DELETE behavior without config.params', async () => {
    await apiClient.get('/portfolio');
    await apiClient.post('/projects', { title: 'New' });
    await apiClient.put('/personal-info', { name: 'Aman' });
    await apiClient.delete('/projects/7');

    assert.equal(calls.length, 4);
    assert.equal(calls[0].url, `${API_BASE_URL}/portfolio`);
    assert.equal(calls[0].options.method, 'GET');

    assert.equal(calls[1].url, `${API_BASE_URL}/projects`);
    assert.equal(calls[1].options.method, 'POST');
    assert.equal(calls[1].options.body, JSON.stringify({ title: 'New' }));

    assert.equal(calls[2].url, `${API_BASE_URL}/personal-info`);
    assert.equal(calls[2].options.method, 'PUT');
    assert.equal(calls[2].options.body, JSON.stringify({ name: 'Aman' }));

    assert.equal(calls[3].url, `${API_BASE_URL}/projects/7`);
    assert.equal(calls[3].options.method, 'DELETE');
  });

  it('rejects cleanly on network errors without ReferenceError', async () => {
    globalThis.fetch = async () => {
      throw new Error('Network down');
    };

    await assert.rejects(
      () => apiClient.patch('/projects/1', { title: 'Fail' }),
      (err) => {
        assert.equal(err.status, undefined);
        assert.equal(err.message, 'Network down');
        assert.equal(err.details, null);
        assert.equal(err.fieldErrors, null);
        assert.ok(err.originalError instanceof Error);
        return true;
      }
    );
  });
});
