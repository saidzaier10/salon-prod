function toInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function toBool(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return fallback;
}

function parseCorsOrigins(value) {
  return String(value || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

const nodeEnv = process.env.NODE_ENV || 'development';
const rawFrontendUrl = process.env.FRONTEND_URL;
const fallbackFrontendUrl = 'http://localhost:5173';
const resolvedFrontendUrl = rawFrontendUrl || fallbackFrontendUrl;

const env = Object.freeze({
  nodeEnv,
  port: toInt(process.env.PORT, 3001),
  frontendUrl: resolvedFrontendUrl,
  corsAllowedOrigins: parseCorsOrigins(resolvedFrontendUrl),
  jwtSecret: process.env.JWT_SECRET || '',
  trustProxy: toBool(process.env.TRUST_PROXY, false),
  redisUrl: process.env.REDIS_URL || '',
  cancelDeadlineHours: toInt(process.env.CANCEL_DEADLINE_HOURS, 2),
  enableReminderCron: toBool(process.env.ENABLE_REMINDER_CRON, true),
  bookingsPageSizeDefault: toInt(process.env.BOOKINGS_PAGE_SIZE_DEFAULT, 50),
  bookingsPageSizeMax: toInt(process.env.BOOKINGS_PAGE_SIZE_MAX, 200),
});

function validateEnv(config) {
  if (config.nodeEnv === 'production' && !rawFrontendUrl) {
    throw new Error('FRONTEND_URL doit être défini en production.');
  }

  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET doit être défini et contenir au moins 32 caractères.');
  }

  if (config.cancelDeadlineHours < 1 || config.cancelDeadlineHours > 72) {
    throw new Error('CANCEL_DEADLINE_HOURS doit être compris entre 1 et 72.');
  }

  if (config.bookingsPageSizeDefault < 1 || config.bookingsPageSizeDefault > config.bookingsPageSizeMax) {
    throw new Error('BOOKINGS_PAGE_SIZE_DEFAULT doit être entre 1 et BOOKINGS_PAGE_SIZE_MAX.');
  }

  if (config.bookingsPageSizeMax < 1 || config.bookingsPageSizeMax > 500) {
    throw new Error('BOOKINGS_PAGE_SIZE_MAX doit être compris entre 1 et 500.');
  }
}

validateEnv(env);

module.exports = { env };
