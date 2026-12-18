const { createClient } = require('redis');

let client;
let connectionPromise;
let redisUnavailable = false;

function getClient() {
  if (!process.env.REDIS_URL) return null;

  if (!client) {
    client = createClient({ url: process.env.REDIS_URL });
    client.on('error', (error) => {
      if (!redisUnavailable) {
        console.error('Redis cache unavailable; continuing without cache:', error.message);
        redisUnavailable = true;
      }
    });
    client.on('ready', () => {
      redisUnavailable = false;
    });
  }

  return client;
}

async function getConnection() {
  const redis = getClient();
  if (!redis) return null;

  if (!redis.isOpen) {
    if (!connectionPromise) {
      connectionPromise = redis.connect().catch((error) => {
        redisUnavailable = true;
        connectionPromise = null;
        throw error;
      });
    }
    await connectionPromise;
  }

  return redis;
}

async function getJson(key) {
  try {
    const redis = await getConnection();
    if (!redis) return null;
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error('Redis read failed; using PostgreSQL:', error.message);
    return null;
  }
}

async function setJson(key, value, ttlSeconds = 60) {
  try {
    const redis = await getConnection();
    if (!redis) return;
    await redis.set(key, JSON.stringify(value), { EX: ttlSeconds });
  } catch (error) {
    console.error('Redis write failed; response served without cache:', error.message);
  }
}

async function invalidateHotelSearch() {
  try {
    const redis = await getConnection();
    if (!redis) return;
    const keys = await redis.keys('hotels:search:*');
    if (keys.length) await redis.del(keys);
  } catch (error) {
    console.error('Redis invalidation failed:', error.message);
  }
}

async function close() {
  if (client && client.isOpen) await client.quit();
}

module.exports = { getJson, setJson, invalidateHotelSearch, close };
