import { createServer } from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createModelProvider, ExternalProvider, MockProvider } from '../src/index.js';

test('MockProvider generates a local response without an API key', async () => {
  const provider = new MockProvider();
  const response = await provider.generate({
    modelName: 'origin-mock-v1',
    messages: [{ id: '1', role: 'user', content: 'Hello', createdAt: new Date().toISOString() }],
  });

  assert.match(response.text, /Hello/);
  assert.match(response.text, /no API key was used/);
});

test('createModelProvider creates mock provider by default', () => {
  assert.ok(createModelProvider({ provider: 'mock', baseUrl: 'https://example.com' }) instanceof MockProvider);
});

test('createModelProvider requires an API key for external provider', () => {
  assert.throws(() => createModelProvider({ provider: 'external', baseUrl: 'https://example.com' }), /API key/);
});

test('ExternalProvider calls an OpenAI-compatible provider when configured', async () => {
  const server = createServer((request, response) => {
    assert.equal(request.headers.authorization, 'Bearer test-key');
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify({ choices: [{ message: { content: 'external ok' } }] }));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.equal(typeof address, 'object');

  try {
    const provider = new ExternalProvider({ baseUrl: `http://127.0.0.1:${address.port}`, apiKey: 'test-key' });
    assert.deepEqual(await provider.generate({ modelName: 'test-model', messages: [] }), { text: 'external ok' });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
