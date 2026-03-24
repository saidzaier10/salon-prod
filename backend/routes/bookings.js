// backend/routes/bookings.js
const router      = require("express").Router();
const { randomBytes } = require("crypto");
const requireAuth = require("../middleware/auth");
const { schemas, handleValidation } = require("../middleware/validate");
const { pool }    = require("../db");
const { env }     = require("../config/env");
const { notifyBookingConfirmed, notifyBookingCancelled } = require("../services/notifications");
const { logger }  = require("../services/logger");
const { createRateLimiter } = require("../services/rateLimiter");

const SERVICES = {
  coupe:    { label:"Coupe Cheveux",     duration:45,  priceLabel:"20 €" },
  barbe_ch: { label:"Barbe + Cheveux",   duration:60,  priceLabel:"30 €" },
  barbe:    { label:"Barbe",             duration:30,  priceLabel:"10 – 20 €" },
  colo:     { label:"Coloration",        duration:30,  priceLabel:"5 – 10 €" },
  lissage:  { label:"Lissage Brésilien", duration:60,  priceLabel:"à partir de 20 €" },
  liss_cp:  { label:"Lissage + Coupe",   duration:120, priceLabel:"à partir de 40 €" },
};

// ── FIX 2a : crypto.randomBytes — génération cryptographiquement sûre ─────
// Math.random() remplacé par crypto.randomBytes() → imprévisible même avec
// connaissance du timestamp ou de l'état interne du process.
function genRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  return "ATL-" + Array.from(bytes).map(b => chars[b % chars.length]).join("");
}

// ── FIX 2b : Rate limiter dédié à l'annulation publique ───────────────────
// Sans ce limiteur, un script peut énumérer et annuler tous les RDV du salon.
// 5 tentatives par heure par IP — couvre l'usage légitime (1 client = 1 annulation).
const cancelLimit = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1 heure
  max: 5,
  message: { error: "Trop de tentatives d'annulation. Réessayez dans une heure." },
  keyGenerator: (req) => req.ip,
});

// POST /api/bookings — Créer un RDV (public)
router.post("/",
  schemas.createBooking, handleValidation,
  async (req, res) => {
    const { hairdresserId, serviceId, date, slot, clientName, clientPhone, clientEmail } = req.body;
    const db = await pool.connect();
    try {
      await db.query("BEGIN");

      const { rows: avail } = await db.query(
        `SELECT 1 FROM availability WHERE hairdresser_id=$1 AND date=$2 AND slot=$3 FOR UPDATE`,
        [hairdresserId, date, slot]
      );
      if (!avail.length) {
        await db.query("ROLLBACK");
        return res.status(409).json({ error: "Ce créneau n'est pas disponible." });
      }

      const { rows: dupe } = await db.query(
        `SELECT 1 FROM appointments WHERE hairdresser_id=$1 AND date=$2 AND slot=$3 AND status='confirmed'`,
        [hairdresserId, date, slot]
      );
      if (dupe.length) {
        await db.query("ROLLBACK");
        return res.status(409).json({ error: "Ce créneau vient d'être pris. Choisissez un autre horaire." });
      }

      let ref, refExists = true;
      while (refExists) {
        ref = genRef();
        const { rows } = await db.query("SELECT 1 FROM appointments WHERE ref=$1", [ref]);
        refExists = rows.length > 0;
      }

      let appt;
      try {
        ({ rows: [appt] } = await db.query(
          `INSERT INTO appointments
             (ref, hairdresser_id, service_id, date, slot, client_name, client_phone, client_email, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'confirmed') RETURNING *`,
          [ref, hairdresserId, serviceId, date, slot, clientName.trim(), clientPhone||null, clientEmail||null]
        ));
      } catch (insertError) {
        if (insertError.code === "23505" && insertError.constraint === "idx_appt_confirmed_unique_slot") {
          await db.query("ROLLBACK");
          return res.status(409).json({ error: "Ce créneau vient d'être pris. Choisissez un autre horaire." });
        }
        throw insertError;
      }

      await db.query("COMMIT");
      logger.info({ ref, hairdresserId, date, slot }, "Réservation créée");

      const { rows: [h] } = await pool.query("SELECT name FROM hairdressers WHERE id=$1", [hairdresserId]);
      notifyBookingConfirmed(appt, h.name, SERVICES[serviceId]).catch(e =>
        logger.error({ ref, error: e.message }, "Notification booking échouée")
      );

      res.status(201).json({
        ref: appt.ref, status: appt.status,
        hairdresserId: appt.hairdresser_id, serviceId: appt.service_id,
        date: appt.date, slot: appt.slot, clientName: appt.client_name,
      });
    } catch (e) {
      await db.query("ROLLBACK");
      throw e;
    } finally {
      db.release();
    }
  }
);

// GET /api/bookings/:ref — Détail (public)
// ── FIX 1 : ne retourne JAMAIS les données personnelles du client ──────────
// client_name, client_phone, client_email sont exclus de la réponse publique.
// Seules les infos nécessaires à la confirmation/annulation sont exposées.
router.get("/:ref",
  schemas.bookingRef, handleValidation,
  async (req, res) => {
    const { rows } = await pool.query(
      `SELECT ref, hairdresser_id, service_id, date::text, slot, status, created_at
       FROM appointments WHERE ref=$1`,
      [req.params.ref.toUpperCase()]
    );
    if (!rows.length) return res.status(404).json({ error: "Référence introuvable." });
    res.json(rows[0]);
  }
);

// DELETE /api/bookings/:ref — Annulation client
// ── FIX 2b : cancelLimit appliqué ici ────────────────────────────────────
router.delete("/:ref",
  cancelLimit,
  schemas.bookingRef, handleValidation,
  async (req, res) => {
    const { rows } = await pool.query("SELECT * FROM appointments WHERE ref=$1", [req.params.ref.toUpperCase()]);
    if (!rows.length) return res.status(404).json({ error: "Référence introuvable." });

    const appt = rows[0];
    if (appt.status === "cancelled") return res.status(409).json({ error: "Déjà annulé." });

    const deadlineH = env.cancelDeadlineHours;
    const hoursLeft = (new Date(`${appt.date}T${appt.slot}:00`) - Date.now()) / 3_600_000;
    if (hoursLeft < deadlineH)
      return res.status(403).json({ error: `Annulation impossible moins de ${deadlineH}h avant le RDV.` });

    await pool.query(`UPDATE appointments SET status='cancelled', cancelled_at=NOW() WHERE ref=$1`, [appt.ref]);
    logger.info({ ref: appt.ref }, "RDV annulé par le client");
    notifyBookingCancelled(appt).catch(e => logger.error({ ref: appt.ref, error: e.message }, "Notification annulation échouée"));

    res.json({ ok: true, ref: appt.ref });
  }
);

// GET /api/bookings — Liste admin
router.get("/",
  requireAuth,
  [...schemas.dateQuery, ...schemas.bookingsListQuery],
  handleValidation,
  async (req, res) => {
    const { date } = req.query;
    const requestedLimit = Number.parseInt(req.query.limit || '', 10);
    const requestedOffset = Number.parseInt(req.query.offset || '', 10);
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(requestedLimit, env.bookingsPageSizeMax)
      : env.bookingsPageSizeDefault;
    const offset = Number.isFinite(requestedOffset) ? requestedOffset : 0;

    const params = [req.hairdresser.id];
    let q = `SELECT ref, service_id, date::text, slot, client_name, client_phone, status, created_at
             FROM appointments WHERE hairdresser_id=$1`;
    if (date) { q += ` AND date=$2`; params.push(date); }
    params.push(limit, offset);
    q += ` ORDER BY date, slot LIMIT $${params.length - 1} OFFSET $${params.length}`;
    const { rows } = await pool.query(q, params);

    res.setHeader("X-Page-Limit", String(limit));
    res.setHeader("X-Page-Offset", String(offset));
    res.json(rows);
  }
);

// PATCH /api/bookings/:ref/status — Mise à jour statut (admin)
router.patch("/:ref/status",
  requireAuth,
  [...schemas.bookingRef, ...schemas.bookingStatus], handleValidation,
  async (req, res) => {
    const { status } = req.body;
    const { rows } = await pool.query(
      "SELECT * FROM appointments WHERE ref=$1 AND hairdresser_id=$2",
      [req.params.ref, req.hairdresser.id]
    );
    if (!rows.length) return res.status(404).json({ error: "RDV introuvable." });
    if (rows[0].status === "cancelled") return res.status(409).json({ error: "Déjà annulé." });

    const extra = status === "cancelled" ? ", cancelled_at=NOW()" : "";
    await pool.query(`UPDATE appointments SET status=$1${extra} WHERE ref=$2`, [status, req.params.ref]);

    logger.info({ ref: req.params.ref, status, admin: req.hairdresser.id }, "Statut RDV mis à jour");
    if (status === "cancelled") notifyBookingCancelled(rows[0]).catch(console.error);

    res.json({ ok: true, ref: req.params.ref, status });
  }
);

module.exports = router;