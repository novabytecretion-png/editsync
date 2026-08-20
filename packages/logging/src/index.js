const secretKeys = ['apiKey', 'authorization', 'password', 'pin', 'token'];

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== 'object') return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [secretKeys.includes(key.toLowerCase()) ? key : key, secretKeys.includes(key.toLowerCase()) ? '[redacted]' : redact(item)]),
  );
}

function log(level, payload) {
  process.stdout.write(`${JSON.stringify({ level, time: new Date().toISOString(), ...redact(payload) })}\n`);
}

export const logger = {
  info: (payload) => log('info', payload),
  error: (payload) => log('error', payload),
};
