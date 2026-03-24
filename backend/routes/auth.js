// backend/routes/auth.js
const router  = require("express").Router();
const bcrypt  = require("bcrypt");
const jwt     = require("jsonwebtoken");
const { pool }   = require("../db");
const { env } = require("../config/env");
const { schemas, handleValidation } = require("../middleware/validate");
const { logger } = require("../services/logger");

const DUMMY_BCRYPT_HASH = "$2b$10$Ct6fA8fXfpc7I7NX1fQw3e0vBxE2M5f5A4fv0Bf4w2Z4kW0kHxlZq"; // hash for "0000"

// ── FIX 3 : Lockout PIN persisté en PostgreSQL ────────────────────────────
// Avant : Map JS en RAM → le lockout disparaît au redémarrage du process
//         (crash, déploiement, OOM kill) → contournable trivialement.
// Après : table login_attempts en base → survit aux redémarrages, cohérent
//         en multi-instances (plusieurs pods / workers).

function getClientIp(req) {
  return req.ip || req.headers["x-forwarded-for"] || "unknown";
}

async function getLockoutState(hairdresserId, sourceIp) {
  const { rows } = await pool.query(
    `SELECT count, locked_until
     FROM login_attempts_v2
     WHERE hairdresser_id = $1 AND source_ip = $2`,
    [hairdresserId, sourceIp]
  );
  return rows[0] || { count: 0, locked_until: null };
}

async function incrementAttempts(hairdresserId, sourceIp) {
  // UPSERT atomique : incrémente le compteur ou crée la ligne
  const { rows } = await pool.query(
    `INSERT INTO login_attempts_v2 (hairdresser_id, source_ip, count, locked_until)
     VALUES ($1, $2, 1, NULL)
     ON CONFLICT (hairdresser_id, source_ip) DO UPDATE
       SET count       = login_attempts_v2.count + 1,
           locked_until = NULL
     RETURNING count`,
    [hairdresserId, sourceIp]
  );
  return rows[0].count;
}

async function setLocked(hairdresserId, sourceIp, seconds = 30) {
  await pool.query(
    `INSERT INTO login_attempts_v2 (hairdresser_id, source_ip, count, locked_until)
     VALUES ($1, $2, 0, NOW() + ($3 || ' seconds')::INTERVAL)
     ON CONFLICT (hairdresser_id, source_ip) DO UPDATE
       SET count        = 0,
           locked_until = NOW() + ($3 || ' seconds')::INTERVAL`,
    [hairdresserId, sourceIp, seconds]
  );
}

async function clearAttempts(hairdresserId, sourceIp) {
  await pool.query(
    `DELETE FROM login_attempts_v2 WHERE hairdresser_id = $1 AND source_ip = $2`,
    [hairdresserId, sourceIp]
  );
}

router.post("/login", schemas.login, handleValidation, async (req, res) => {
  const { hairdresserId, pin } = req.body;
  const sourceIp = getClientIp(req);
  const MAX = parseInt(process.env.MAX_PIN_ATTEMPTS || "3", 10);

  // Vérifier le lockout depuis la base (persistant)
  const state = await getLockoutState(hairdresserId, sourceIp);
  if (state.locked_until && new Date(state.locked_until) > new Date()) {
    const remaining = Math.ceil((new Date(state.locked_until) - Date.now()) / 1000);
    return res.status(429).json({
      error: `Trop de tentatives. Réessayez dans ${remaining}s.`,
      remainingSeconds: remaining,
    });
  }

  const { rows } = await pool.query(
    "SELECT id, name, pin_hash FROM hairdressers WHERE id=$1",
    [hairdresserId]
  );
  const h = rows[0] || null;
  const hashToCheck = h ? h.pin_hash : DUMMY_BCRYPT_HASH;
  const ok = await bcrypt.compare(pin, hashToCheck);

  if (!ok) {
    const newCount = await incrementAttempts(hairdresserId, sourceIp);
    if (newCount >= MAX) {
      const lockSeconds = parseInt(process.env.LOCKOUT_SECONDS || "30", 10);
      await setLocked(hairdresserId, sourceIp, lockSeconds);
      logger.warn({ hairdresserId, sourceIp }, "PIN lockout déclenché (PostgreSQL)");
      return res.status(429).json({ error: `Trop de tentatives. Bloqué ${lockSeconds}s.` });
    }
    return res.status(401).json({ error: "Identifiants invalides." });
  }

  if (!h) {
    return res.status(401).json({ error: "Identifiants invalides." });
  }

  // Succès : purger le compteur
  await clearAttempts(hairdresserId, sourceIp);
  logger.info({ hairdresserId }, "Connexion admin réussie");

  // ── FIX 4 : JWT en cookie HttpOnly ────────────────────────────────────────
  // Avant : token retourné dans le corps JSON → stocké en sessionStorage
  //         → accessible via JS → volable par XSS.
  // Après : cookie HttpOnly + Secure + SameSite=Strict → jamais accessible
  //         depuis JavaScript, envoyé automatiquement par le navigateur.
  const token = jwt.sign(
    { sub: h.id, name: h.name },
    env.jwtSecret,
    { expiresIn: process.env.JWT_EXPIRES_IN || "8h" }
  );

  const isProd = process.env.NODE_ENV === "production";
  res.cookie("auth_token", token, {
    httpOnly: true,               // Inaccessible depuis JS
    secure:   isProd,             // HTTPS uniquement en prod
    sameSite: "strict",           // Bloque les requêtes cross-site (CSRF)
    maxAge:   8 * 60 * 60 * 1000, // 8h en millisecondes
    path:     "/api",             // Cookie limité au chemin /api
  });

  // On retourne toujours les infos du coiffeur (pas le token)
  res.json({ hairdresser: { id: h.id, name: h.name } });
});

// Déconnexion : effacer le cookie
router.post("/logout", (req, res) => {
  res.clearCookie("auth_token", { path: "/api" });
  res.json({ ok: true });
});

module.exports = router;