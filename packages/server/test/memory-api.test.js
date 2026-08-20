import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore } from '../../memory/src/index.js';
import { MockProvider } from '../../models/src/index.js';
import { buildApp } from '../src/app.js';

const config = { provider: 'mock', modelName: 'origin-mock-v1', baseUrl: 'https://example.com', serverHost: '127.0.0.1', serverPort: 4317 };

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

function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'origin-memory-api-'));
  const store = new MemoryStore(join(dir, 'origin.sqlite'));
  const app = buildApp({ ...config, databasePath: join(dir, 'origin.sqlite') }, new MockProvider(), store);
  return { app, store, dir };
}

test('memory API creates, lists, gets, edits, and deletes memory safely', async () => {
  const { app, store, dir } = setup();
  try {
    const created = await request(app, { method: 'POST', path: '/api/memories' }, { category: 'preference', content: 'Prefer Hinglish.', importance: 2, enabled: true });
    assert.equal(created.status, 201);
    assert.equal(created.payload.memory.source, 'user');

    const id = created.payload.memory.id;
    assert.equal((await request(app, { method: 'GET', path: '/api/memories?category=preference' })).payload.memories.length, 1);
    assert.equal((await request(app, { method: 'GET', path: `/api/memories/${id}` })).payload.memory.content, 'Prefer Hinglish.');
    assert.equal((await request(app, { method: 'PATCH', path: `/api/memories/${id}` }, { enabled: false })).payload.memory.enabled, false);
    assert.equal((await request(app, { method: 'DELETE', path: `/api/memories/${id}` })).status, 200);
  } finally {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('memory API requires explicit confirmation before clearing all memory', async () => {
  const { app, store, dir } = setup();
  try {
    store.createMemory({ category: 'goal', content: 'Finish Phase 2.', source: 'user', importance: 3, enabled: true });
    assert.equal((await request(app, { method: 'DELETE', path: '/api/memories' }, { confirm: 'wrong' })).status, 400);
    assert.equal(store.listMemories().length, 1);
    assert.equal((await request(app, { method: 'DELETE', path: '/api/memories' }, { confirm: 'CLEAR ALL MEMORIES' })).status, 200);
    assert.equal(store.listMemories().length, 0);
  } finally {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
