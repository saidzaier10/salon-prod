// backend/server.js
require("dotenv").config();

const express   = require("express");
const cors      = require("cors");
const cookieParser = require("cookie-parser");
const helmet    = require("helmet");
const cron      = require("node-cron");
const { pool }  = require("./db");
const { env }   = require("./config/env");
const { logger, httpLogger } = require("./services/logger");
const { notifyReminder }     = require("./services/notifications");
const { createRateLimiter, shutdownRateLimiter } = require("./services/rateLimiter");

const app = express();

async function processInBatches(items, worker, concurrency = 8) {
  const queue = [...items];
  const stats = { success: 0, failed: 0 };

  const runWorker = async () => {
    while (queue.length > 0) {
      const item = queue.shift();
      try {
        await worker(item);
        stats.success += 1;
      } catch {
        stats.failed += 1;
      }
    }
  };

  const workerCount = Math.max(1, Math.min(concurrency, items.length || 1));
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return stats;
}

// ── Sécurité ─────────────────────────────────────────────────────
app.use(helmet());
app.disable("x-powered-by");
app.set("trust proxy", env.trustProxy ? 1 : false);
app.use(cors({
  origin(origin, callback) {
    // Autorise les clients non-browser (curl, health checks) sans Origin.
    if (!origin) {
      return callback(null, true);
    }

    if (env.corsAllowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Origine non autorisée par CORS."));
  },
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: "50kb" }));
app.use(httpLogger);

// ── Rate limiting ─────────────────────────────────────────────────
app.use(createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { error: "Trop de requêtes. Réessayez dans 15 minutes." },
}));
app.use("/api/auth", createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: "Trop de tentatives de connexion." },
}));

// ── Routes ────────────────────────────────────────────────────────
app.use("/api/auth",         require("./routes/auth"));
app.use("/api/availability", require("./routes/availability"));
app.use("/api/bookings",     require("./routes/bookings"));

// ── Health check ──────────────────────────────────────────────────
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", db: "connected", ts: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: "error", db: "disconnected" });
  }
});

// ── Gestion d'erreurs globale ─────────────────────────────────────
app.use((err, req, res, _next) => {
  logger.error({ err, method: req.method, url: req.url }, "Erreur non gérée");
  res.status(err.status || 500).json({
    error: (err.status && err.status < 500) ? err.message : "Erreur interne du serveur.",
  });
});

// ── CRON — Rappels SMS la veille à 18h00 ─────────────────────────
if (env.enableReminderCron) {
  cron.schedule("0 18 * * *", async () => {
    try {
      logger.info("CRON: envoi des rappels RDV du lendemain");
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateStr = tomorrow.toISOString().split("T")[0];

      const { rows } = await pool.query(
        `SELECT a.*, h.name as hairdresser_name
         FROM appointments a JOIN hairdressers h ON h.id=a.hairdresser_id
         WHERE a.date=$1 AND a.status='confirmed' AND a.client_phone IS NOT NULL`,
        [dateStr]
      );

      const { success, failed } = await processInBatches(rows, async (appt) => {
        try {
          await notifyReminder(appt, appt.hairdresser_name);
        } catch (e) {
          logger.error({ ref: appt.ref, error: e.message }, "CRON: rappel échoué");
          throw e;
        }
      }, 8);

      logger.info({ total: rows.length, sent: success, failed }, "CRON: rappels terminés");
    } catch (error) {
      logger.error({ error: error.message }, "CRON: erreur non gérée");
    }
  }, { timezone: "Europe/Paris" });
} else {
  logger.info("CRON: rappels désactivés pour cette instance (ENABLE_REMINDER_CRON=false)");
}

// ── Démarrage ─────────────────────────────────────────────────────
app.listen(env.port, () => {
  logger.info({ port: env.port, env: env.nodeEnv }, "🚀 API démarrée");
});

// Graceful shutdown
process.on("SIGTERM", async () => {
  logger.info("SIGTERM reçu — fermeture propre");
  await shutdownRateLimiter();
  await pool.end();
  process.exit(0);
});

process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "Promise rejetée non gérée");
});

process.on("uncaughtException", (error) => {
  logger.fatal({ error }, "Exception non capturée");
  process.exit(1);
});
