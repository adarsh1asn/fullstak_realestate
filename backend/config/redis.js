// Redis is optional: if REDIS_URL is missing, caching is silently skipped.
const Redis = require('ioredis');
const client = process.env.REDIS_URL ? new Redis(process.env.REDIS_URL) : null;
if (client) client.on('error', (e) => console.error('Redis error', e.message));

exports.cacheGet = async (key) => {
  if (!client) return null;
  const v = await client.get(key);
  return v ? JSON.parse(v) : null;
};
exports.cacheSet = async (key, value, ttl = 60) => {
  if (client) await client.set(key, JSON.stringify(value), 'EX', ttl);
};
exports.cacheClear = async (prefix) => {
  if (!client) return;
  const keys = await client.keys(`${prefix}*`);
  if (keys.length) await client.del(keys);
};
