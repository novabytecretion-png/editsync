import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ConversationService } from '../../conversation/src/index.js';
import { logger } from '../../logging/src/index.js';
import { memoryCategories, MemoryStore } from '../../memory/src/index.js';
import { json } from '../../shared/src/index.js';

const webRoot = fileURLToPath(new URL('../../../apps/web', import.meta.url));
const contentTypes = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

export function buildApp(config, provider, memoryStore = new MemoryStore(config.databasePath)) {
  const conversation = new ConversationService(provider, config.modelName, memoryStore);

  return createServer(async (request, response) => {
    logger.info({ event: 'request', method: request.method, url: request.url });

    try {
      const url = new URL(request.url || '/', `http://${config.serverHost}`);
      if (url.pathname === '/api/health' && request.method === 'GET') return json(response, 200, { ok: true, provider: provider.id });
      if (url.pathname === '/api/conversation' && request.method === 'GET') return json(response, 200, { conversation: conversation.getConversation() });
      if (url.pathname === '/api/conversation' && request.method === 'DELETE') {
        conversation.clearConversation();
        return json(response, 200, { ok: true, conversation: [] });
      }
      if (url.pathname === '/api/chat' && request.method === 'POST') return handleChat(request, response, conversation);
      if (url.pathname === '/api/memories') return handleMemories(request, response, memoryStore, url);
      if (url.pathname.startsWith('/api/memories/')) return handleOneMemory(request, response, memoryStore, url.pathname.split('/').pop());
      if (url.pathname.startsWith('/api/')) return json(response, 404, { error: 'API route not found.' });

      return serveStatic(request.url || '/', response);
    } catch (error) {
      logger.error({ event: 'request_failed', error: error instanceof Error ? error.message : 'Unknown error' });
      return json(response, 500, { error: 'ORIGIN encountered an unexpected server error.' });
    }
  });
}

async function handleChat(request, response, conversation) {
  const body = await readBody(request);
  const message = typeof body.message === 'string' ? body.message : '';

  if (!message.trim() || message.length > 4000) return json(response, 400, { error: 'Please enter a message between 1 and 4000 characters.' });

  try {
    return json(response, 200, await conversation.sendUserMessage(message));
  } catch (error) {
    return json(response, 502, { error: error instanceof Error ? error.message : 'Unknown error.' });
  }
}

async function handleMemories(request, response, memoryStore, url) {
  if (request.method === 'GET') {
    const category = url.searchParams.get('category') || undefined;
    return json(response, 200, { categories: memoryCategories, memories: memoryStore.listMemories({ category }) });
  }

  if (request.method === 'POST') {
    const body = await readBody(request);
    try {
      const memory = memoryStore.createMemory({ ...body, source: 'user' });
      logger.info({ event: 'memory_created', memoryId: memory.id, category: memory.category });
      return json(response, 201, { memory });
    } catch (error) {
      return json(response, 400, { error: error instanceof Error ? error.message : 'Invalid memory input.' });
    }
  }

  if (request.method === 'DELETE') {
    const body = await readBody(request);
    if (body.confirm !== 'CLEAR ALL MEMORIES') return json(response, 400, { error: 'Clearing all memories requires confirmation text: CLEAR ALL MEMORIES.' });
    const deleted = memoryStore.clearAllMemories();
    logger.info({ event: 'memories_cleared', deletedCount: deleted });
    return json(response, 200, { ok: true, deleted });
  }

  return json(response, 405, { error: 'Method not allowed.' });
}

async function handleOneMemory(request, response, memoryStore, id) {
  if (!id) return json(response, 404, { error: 'Memory not found.' });

  if (request.method === 'GET') {
    const memory = memoryStore.getMemory(id);
    return memory ? json(response, 200, { memory }) : json(response, 404, { error: 'Memory not found.' });
  }

  if (request.method === 'PATCH') {
    const body = await readBody(request);
    try {
      const memory = memoryStore.updateMemory(id, body);
      if (!memory) return json(response, 404, { error: 'Memory not found.' });
      logger.info({ event: 'memory_updated', memoryId: memory.id, category: memory.category });
      return json(response, 200, { memory });
    } catch (error) {
      return json(response, 400, { error: error instanceof Error ? error.message : 'Invalid memory input.' });
    }
  }

  if (request.method === 'DELETE') {
    const deleted = memoryStore.deleteMemory(id);
    if (deleted) logger.info({ event: 'memory_deleted', memoryId: id });
    return deleted ? json(response, 200, { ok: true }) : json(response, 404, { error: 'Memory not found.' });
  }

  return json(response, 405, { error: 'Method not allowed.' });
}

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  if (chunks.length === 0) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function serveStatic(url, response) {
  const cleanPath = normalize(decodeURIComponent(url.split('?')[0])).replace(/^\.\.(\/|\\|$)/, '');
  const requestedPath = cleanPath === '/' ? '/index.html' : cleanPath;
  const filePath = join(webRoot, requestedPath);
  const content = await readFile(filePath).catch(() => readFile(join(webRoot, 'index.html')));
  response.writeHead(200, { 'content-type': contentTypes[extname(filePath)] || 'text/html; charset=utf-8' });
  response.end(content);
}
