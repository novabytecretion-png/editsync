import test from 'node:test';
import assert from 'node:assert/strict';
import { MockProvider } from '../../models/src/index.js';
import { buildApp } from '../src/app.js';

const config = {
  provider: 'mock',
  modelName: 'origin-mock-v1',
  baseUrl: 'https://example.com',
  serverHost: '127.0.0.1',
  serverPort: 4317,
};

async function request(server, options, body) {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}${options.path}`, {
    method: options.method,
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json();
  await new Promise((resolve) => server.close(resolve));
  return { status: response.status, payload };
}

test('API returns health status', async () => {
  const result = await request(buildApp(config, new MockProvider()), { method: 'GET', path: '/api/health' });
  assert.equal(result.status, 200);
  assert.deepEqual(result.payload, { ok: true, provider: 'mock' });
});

test('API accepts a chat message', async () => {
  const result = await request(buildApp(config, new MockProvider()), { method: 'POST', path: '/api/chat' }, { message: 'Hello API' });
  assert.equal(result.status, 200);
  assert.match(result.payload.reply.content, /Hello API/);
});

test('API rejects empty chat messages', async () => {
  const result = await request(buildApp(config, new MockProvider()), { method: 'POST', path: '/api/chat' }, { message: '' });
  assert.equal(result.status, 400);
});
