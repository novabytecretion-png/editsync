import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig, safeConfigForLogs } from '../src/index.js';

test('loadConfig loads safe defaults for local development', () => {
  const config = loadConfig({});
  assert.equal(config.provider, 'mock');
  assert.equal(config.serverHost, '127.0.0.1');
  assert.equal(config.serverPort, 4317);
});

test('loadConfig requires an API key for external provider mode', () => {
  assert.throws(() => loadConfig({ ORIGIN_MODEL_PROVIDER: 'external' }), /ORIGIN_MODEL_API_KEY/);
});

test('safeConfigForLogs redacts API keys', () => {
  const config = loadConfig({ ORIGIN_MODEL_PROVIDER: 'external', ORIGIN_MODEL_API_KEY: 'secret' });
  assert.equal(safeConfigForLogs(config).apiKey, 'redacted');
});
