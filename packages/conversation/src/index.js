import { logger } from '../../logging/src/index.js';
import { createId } from '../../shared/src/index.js';

export class ConversationService {
  constructor(provider, modelName, memoryStore = null) {
    this.provider = provider;
    this.modelName = modelName;
    this.memoryStore = memoryStore;
    this.messages = [];
  }

  getConversation() {
    return [...this.messages];
  }

  clearConversation() {
    this.messages = [];
    logger.info({ event: 'conversation_cleared' });
  }

  async sendUserMessage(content) {
    const trimmed = content.trim();

    if (!trimmed) throw new Error('Message cannot be empty.');
    if (trimmed.length > 4000) throw new Error('Message is too long. Please keep it under 4000 characters.');

    const userMessage = this.createMessage('user', trimmed);
    const memoryContext = this.buildMemoryContext(trimmed);
    const context = [...memoryContext, ...this.messages, userMessage];

    try {
      logger.info({ event: 'model_call_started', provider: this.provider.id, messageCount: context.length, memoryCount: memoryContext.length });
      const response = await this.provider.generate({ messages: context, modelName: this.modelName });
      const reply = this.createMessage('assistant', response.text);
      this.messages = [...this.messages, userMessage, reply];
      logger.info({ event: 'model_call_succeeded', provider: this.provider.id });
      return { conversation: this.getConversation(), reply };
    } catch (error) {
      logger.error({ event: 'model_call_failed', provider: this.provider.id, error: error instanceof Error ? error.message : 'Unknown error' });
      throw new Error('ORIGIN could not get a response from the selected model provider. Please check configuration and try again.');
    }
  }

  buildMemoryContext(userMessage) {
    if (!this.memoryStore) return [];

    const memories = this.memoryStore.getRelevantMemories(userMessage, 5);
    if (memories.length === 0) return [];

    return [
      this.createMessage(
        'system',
        `Long-term memory context follows. These are user-controlled saved notes, not guaranteed facts. Use them carefully and do not claim certainty.\n${memories.map((memory) => `- [${memory.category}, importance ${memory.importance}] ${memory.content}`).join('\n')}`,
      ),
    ];
  }

  createMessage(role, content) {
    return { id: createId(role), role, content, createdAt: new Date().toISOString() };
  }
}
