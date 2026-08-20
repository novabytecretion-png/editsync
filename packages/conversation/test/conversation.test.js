import test from 'node:test';
import assert from 'node:assert/strict';
import { MockProvider } from '../../models/src/index.js';
import { ConversationService } from '../src/index.js';

test('ConversationService stores basic in-memory conversation state', async () => {
  const service = new ConversationService(new MockProvider(), 'origin-mock-v1');
  const result = await service.sendUserMessage('Namaste');

  assert.equal(result.conversation.length, 2);
  assert.equal(result.reply.role, 'assistant');
  assert.equal(service.getConversation().length, 2);
});

test('ConversationService handles provider failures with a safe error', async () => {
  const failingProvider = {
    id: 'failing',
    generate: async () => {
      throw new Error('raw provider secret');
    },
    healthCheck: async () => ({ ok: false, provider: 'failing' }),
  };
  const service = new ConversationService(failingProvider, 'bad-model');

  await assert.rejects(() => service.sendUserMessage('Hello'), /could not get a response/);
  assert.equal(service.getConversation().length, 0);
});
