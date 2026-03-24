// backend/middleware/auth.js
// ── FIX 4 : lecture du JWT depuis le cookie HttpOnly ──────────────────────
// Avant : token extrait du header Authorization: Bearer <token>
//         --> le frontend devait stocker le token en sessionStorage (accessible JS).
// Apres  : token lu depuis le cookie auth_token (httpOnly) --> jamais accessible
//         depuis le code JavaScript du frontend, envoye automatiquement.
//
// Retrocompatibilite : on tente le cookie EN PREMIER, puis le header Bearer
// (pour les clients API / tests / mobile qui ne gerent pas les cookies).

const jwt = require("jsonwebtoken");
const { env } = require("../config/env");

module.exports = function requireAuth(req, res, next) {
  // 1. Cookie HttpOnly (navigateur)
  const tokenFromCookie = req.cookies && req.cookies.auth_token || null;

  // 2. Header Bearer (API clients, tests)
  const header = req.headers.authorization || "";
  const tokenFromHeader = header.startsWith("Bearer ") ? header.slice(7) : null;

  const token = tokenFromCookie || tokenFromHeader;

  if (!token) {
    return res.status(401).json({ error: "Non authentifie." });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.hairdresser = { id: payload.sub, name: payload.name };
    next();
  } catch (e) {
    const expired = e.name === "TokenExpiredError";
    if (expired && tokenFromCookie) {
      res.clearCookie("auth_token", { path: "/api" });
    }
    return res.status(401).json({ error: expired ? "Session expiree." : "Token invalide." });
  }
};