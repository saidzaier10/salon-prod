const rateLimit = require("express-rate-limit");
const Redis = require("ioredis");
const { RedisStore } = require("rate-limit-redis");

const { env } = require("../config/env");
const { logger } = require("./logger");

let redisClient = null;
let sharedStore = undefined;

if (env.redisUrl) {
  try {
    redisClient = new Redis(env.redisUrl, {
      maxRetriesPerRequest: 1,
      enableReadyCheck: true,
      lazyConnect: false,
    });

    redisClient.on("error", (error) => {
      logger.error({ error: error.message }, "Rate limiting Redis error");
    });

    sharedStore = new RedisStore({
      sendCommand: (...args) => redisClient.call(...args),
      prefix: "rl:latelier:",
    });

    logger.info("Rate limiting store: Redis");
  } catch (error) {
    logger.error({ error: error.message }, "Rate limiting Redis init failed, fallback to memory");
    redisClient = null;
    sharedStore = undefined;
  }
} else {
  logger.info("Rate limiting store: in-memory");
}

function createRateLimiter(options) {
  return rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    store: sharedStore,
    ...options,
  });
}

async function shutdownRateLimiter() {
  if (!redisClient) return;
  try {
    await redisClient.quit();
  } catch (_error) {
    redisClient.disconnect();
  }
}

module.exports = { createRateLimiter, shutdownRateLimiter };
