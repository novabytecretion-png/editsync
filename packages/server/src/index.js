import { loadConfig, safeConfigForLogs } from '../../config/src/index.js';
import { logger } from '../../logging/src/index.js';
import { MemoryStore } from '../../memory/src/index.js';
import { createModelProvider } from '../../models/src/index.js';
import { buildApp } from './app.js';

const config = loadConfig();
const provider = createModelProvider(config);
const memoryStore = new MemoryStore(config.databasePath);
const server = buildApp(config, provider, memoryStore);

server.listen(config.serverPort, config.serverHost, () => {
  logger.info({ event: 'application_started', config: safeConfigForLogs(config) });
});

function shutdown(signal) {
  logger.info({ event: 'shutdown_started', signal });
  server.close(() => {
    memoryStore.close();
    logger.info({ event: 'shutdown_completed' });
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
