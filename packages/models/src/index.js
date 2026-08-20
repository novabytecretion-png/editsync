export class MockProvider {
  id = 'mock';

  async generate(request) {
    const lastUserMessage = [...request.messages].reverse().find((message) => message.role === 'user');
    const userText = lastUserMessage?.content.trim() || 'there';

    return {
      text: `ORIGIN mock reply: I received "${userText}". This free local provider is working and no API key was used.`,
    };
  }

  async healthCheck() {
    return { ok: true, provider: this.id };
  }
}

export class ExternalProvider {
  id = 'external';

  constructor(options) {
    this.options = options;
  }

  async generate(request) {
    const response = await fetch(`${this.options.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${this.options.apiKey}`,
      },
      body: JSON.stringify({
        model: request.modelName,
        messages: request.messages.map((message) => ({ role: message.role, content: message.content })),
      }),
    });

    if (!response.ok) {
      throw new Error(`External model provider returned ${response.status}.`);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;

    if (!text) {
      throw new Error('External model provider returned an empty response.');
    }

    return { text };
  }

  async healthCheck() {
    return { ok: true, provider: this.id };
  }
}

export function createModelProvider(config) {
  if (config.provider === 'external') {
    if (!config.apiKey) throw new Error('External provider selected without an API key.');
    return new ExternalProvider({ baseUrl: config.baseUrl, apiKey: config.apiKey });
  }

  return new MockProvider();
}
