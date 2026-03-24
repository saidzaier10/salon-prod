// backend/services/logger.js
// Logging structuré JSON avec pino
// En dev → pino-pretty (lisible) / En prod → JSON brut (collecté par Datadog/Loki/CloudWatch)

const pino = require("pino");

const logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "production" ? "info" : "debug"),
  ...(process.env.NODE_ENV !== "production" && {
    transport: {
      target: "pino-pretty",
      options: { colorize: true, translateTime: "HH:MM:ss", ignore: "pid,hostname" },
    },
  }),
  // Masquage automatique des données sensibles dans les logs
  redact: {
    paths: ["req.headers.authorization", "*.pin", "*.pin_hash", "*.password"],
    censor: "[REDACTED]",
  },
  base: { service: "latelier-api", env: process.env.NODE_ENV || "development" },
});

// ── Middleware Express ────────────────────────────────────────────
function httpLogger(req, res, next) {
  const start = Date.now();
  const { method, url, ip } = req;

  res.on("finish", () => {
    const ms    = Date.now() - start;
    const level = res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info";
    logger[level]({ method, url, status: res.statusCode, ms, ip }, "http");
  });

  next();
}

module.exports = { logger, httpLogger };
