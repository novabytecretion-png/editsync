import test from 'node:test';
import assert from 'node:assert/strict';
import { ConversationService } from '../src/index.js';

test('ConversationService includes enabled relevant memories as separate context', async () => {
  let receivedMessages = [];
  const memoryStore = {
    getRelevantMemories: () => [{ category: 'preference', importance: 2, content: 'User prefers Hinglish explanations.' }],
  };
  const provider = {
    id: 'capture',
    generate: async (request) => {
      receivedMessages = request.messages;
      return { text: 'ok' };
    },
  };
  const service = new ConversationService(provider, 'test-model', memoryStore);

  await service.sendUserMessage('How should you explain this?');

  assert.equal(receivedMessages[0].role, 'system');
  assert.match(receivedMessages[0].content, /Long-term memory context/);
  assert.match(receivedMessages[0].content, /not guaranteed facts/);
  assert.equal(receivedMessages.at(-1).role, 'user');
});

test('ConversationService excludes disabled memories through MemoryStore relevance results', async () => {
  let memoryRequested = false;
  const memoryStore = {
    getRelevantMemories: () => {
      memoryRequested = true;
      return [];
    },
  };
  const provider = {
    id: 'capture',
    generate: async (request) => {
      assert.equal(request.messages[0].role, 'user');
      return { text: 'ok' };
    },
  };
  const service = new ConversationService(provider, 'test-model', memoryStore);

  await service.sendUserMessage('Hello');
  assert.equal(memoryRequested, true);
});
