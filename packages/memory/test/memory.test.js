import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore } from '../src/index.js';

function withStore(callback) {
  const dir = mkdtempSync(join(tmpdir(), 'origin-memory-'));
  const databasePath = join(dir, 'origin.sqlite');
  const store = new MemoryStore(databasePath);
  return Promise.resolve(callback(store, databasePath)).finally(() => {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  });
}

test('initializes the database and creates memory', async () => withStore((store) => {
  const memory = store.createMemory({ category: 'preference', content: 'I prefer Hinglish.', source: 'user', importance: 2, enabled: true });
  assert.equal(memory.category, 'preference');
  assert.equal(memory.content, 'I prefer Hinglish.');
}));

test('retrieves one memory and filters by category', async () => withStore((store) => {
  const preference = store.createMemory({ category: 'preference', content: 'Use short answers.', source: 'user', importance: 2, enabled: true });
  store.createMemory({ category: 'goal', content: 'Build ORIGIN.', source: 'user', importance: 3, enabled: true });

  assert.equal(store.getMemory(preference.id).content, 'Use short answers.');
  assert.equal(store.listMemories({ category: 'preference' }).length, 1);
}));

test('edits, disables, and deletes memories', async () => withStore((store) => {
  const memory = store.createMemory({ category: 'habit', content: 'Works late.', source: 'user', importance: 1, enabled: true });
  const updated = store.updateMemory(memory.id, { content: 'Works in the evening.', enabled: false });

  assert.equal(updated.content, 'Works in the evening.');
  assert.equal(updated.enabled, false);
  assert.equal(store.listMemories({ enabledOnly: true }).length, 0);
  assert.equal(store.deleteMemory(memory.id), true);
  assert.equal(store.getMemory(memory.id), null);
}));

test('clears all memories', async () => withStore((store) => {
  store.createMemory({ category: 'project', content: 'ORIGIN app.', source: 'user', importance: 3, enabled: true });
  store.createMemory({ category: 'goal', content: 'Ship Phase 2.', source: 'user', importance: 3, enabled: true });

  assert.equal(store.clearAllMemories(), 2);
  assert.equal(store.listMemories().length, 0);
}));


test('relevant memory lookup excludes disabled memories', async () => withStore((store) => {
  store.createMemory({ category: 'preference', content: 'Prefers detailed project notes.', source: 'user', importance: 3, enabled: false });
  store.createMemory({ category: 'preference', content: 'Prefers simple project summaries.', source: 'user', importance: 3, enabled: true });

  const relevant = store.getRelevantMemories('project preference');
  assert.equal(relevant.length, 1);
  assert.equal(relevant[0].content, 'Prefers simple project summaries.');
}));

test('persists memory across store restarts', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'origin-memory-'));
  const databasePath = join(dir, 'origin.sqlite');
  const firstStore = new MemoryStore(databasePath);
  firstStore.createMemory({ category: 'instruction', content: 'Explain simply.', source: 'user', importance: 3, enabled: true });
  firstStore.close();

  const secondStore = new MemoryStore(databasePath);
  try {
    assert.equal(secondStore.listMemories().length, 1);
    assert.equal(secondStore.listMemories()[0].content, 'Explain simply.');
  } finally {
    secondStore.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('rejects invalid memory input', async () => withStore((store) => {
  assert.throws(() => store.createMemory({ category: 'secret', content: 'Nope', source: 'user', importance: 2, enabled: true }), /Invalid memory category/);
  assert.throws(() => store.createMemory({ category: 'goal', content: 'Nope', source: 'user', importance: 99, enabled: true }), /importance/);
}));
