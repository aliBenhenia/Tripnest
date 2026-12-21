// Optional cache: used when REDIS_URL is set, otherwise every call goes to the database.
const { redisUrl } = require('../config/env');

let client = null;
if (redisUrl) {
  client = require('redis').createClient({ url: redisUrl });
  client.on('error', (err) => console.error('Redis error:', err.message));
  client.connect().catch(() => {});
}

const attempt = async (action) => {
  if (!client?.isReady) return null;
  try {
    return await action();
  } catch (err) {
    console.error('Redis error:', err.message);
    return null;
  }
};

const getCache = (key) => attempt(async () => JSON.parse(await client.get(key)));
const setCache = (key, value, ttl = 300) => attempt(() => client.setEx(key, ttl, JSON.stringify(value)));
const clearCacheByPrefix = (prefix) => attempt(async () => {
  const keys = await client.keys(`${prefix}*`);
  if (keys.length) await client.del(keys);
});

module.exports = { redisClient: client, getCache, setCache, clearCacheByPrefix };
