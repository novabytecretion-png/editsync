import { existsSync, readFileSync } from 'node:fs';

export function loadDotEnv(filePath = '.env') {
  if (!existsSync(filePath)) return {};

  return Object.fromEntries(
    readFileSync(filePath, 'utf8')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#') && line.includes('='))
      .map((line) => {
        const [key, ...rest] = line.split('=');
        return [key, rest.join('=').replace(/^['"]|['"]$/g, '')];
      }),
  );
}

export function loadConfig(env = process.env) {
  const dotEnv = loadDotEnv();
  const source = { ...dotEnv, ...env };
  const provider = source.ORIGIN_MODEL_PROVIDER || 'mock';
  const serverPort = Number(source.ORIGIN_SERVER_PORT || 4317);

  if (!['mock', 'external'].includes(provider)) {
    throw new Error('ORIGIN_MODEL_PROVIDER must be either "mock" or "external".');
  }

  if (!Number.isInteger(serverPort) || serverPort < 1 || serverPort > 65535) {
    throw new Error('ORIGIN_SERVER_PORT must be a number between 1 and 65535.');
  }

  const config = {
    provider,
    modelName: source.ORIGIN_MODEL_NAME || 'origin-mock-v1',
    apiKey: source.ORIGIN_MODEL_API_KEY || undefined,
    baseUrl: source.ORIGIN_MODEL_BASE_URL || 'https://api.openai.com/v1',
    serverHost: source.ORIGIN_SERVER_HOST || '127.0.0.1',
    serverPort,
    databasePath: source.ORIGIN_DATABASE_PATH || './data/origin.sqlite',
  };

  if (config.provider === 'external' && !config.apiKey) {
    throw new Error('ORIGIN_MODEL_API_KEY is required when ORIGIN_MODEL_PROVIDER=external.');
  }

  return config;
}

export function safeConfigForLogs(config) {
  return { ...config, apiKey: config.apiKey ? 'redacted' : 'not-set' };
}
