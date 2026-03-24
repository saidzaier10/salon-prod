// backend/routes/availability.js
const router      = require("express").Router();
const requireAuth = require("../middleware/auth");
const { schemas, handleValidation } = require("../middleware/validate");
const { pool }    = require("../db");
const { logger }  = require("../services/logger");

// GET /api/availability/:hairdresserId — résumé 14 jours libres (public)
router.get("/:hairdresserId",
  schemas.hairdresserId, handleValidation,
  async (req, res) => {
    const { hairdresserId } = req.params;
    const { rows } = await pool.query(
      `SELECT a.date::text, a.slot
       FROM availability a
       WHERE a.hairdresser_id=$1
         AND a.date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '14 days'
         AND a.slot NOT IN (
           SELECT slot FROM appointments
           WHERE hairdresser_id=$1 AND date=a.date AND status='confirmed'
         )
       ORDER BY a.date, a.slot`,
      [hairdresserId]
    );
    const byDate = {};
    for (const row of rows) {
      if (!byDate[row.date]) byDate[row.date] = [];
      byDate[row.date].push(row.slot);
    }
    res.json({ hairdresserId, availability: byDate });
  }
);

// GET /api/availability/:hairdresserId/:date — créneaux libres pour une date (public)
router.get("/:hairdresserId/:date",
  [...schemas.hairdresserId, ...schemas.availabilityDate], handleValidation,
  async (req, res) => {
    const { hairdresserId, date } = req.params;
    const { rows } = await pool.query(
      `SELECT a.slot
       FROM availability a
       WHERE a.hairdresser_id=$1
         AND a.date=$2
         AND NOT EXISTS (
           SELECT 1
           FROM appointments ap
           WHERE ap.hairdresser_id=a.hairdresser_id
             AND ap.date=a.date
             AND ap.slot=a.slot
             AND ap.status='confirmed'
         )
       ORDER BY a.slot`,
      [hairdresserId, date]
    );
    res.json({ date, hairdresserId, freeSlots: rows.map((r) => r.slot) });
  }
);

// PUT /api/availability/:hairdresserId/:date — définit les créneaux (admin JWT)
router.put("/:hairdresserId/:date",
  requireAuth,
  [...schemas.hairdresserId, ...schemas.availabilityDate, ...schemas.availabilitySlots],
  handleValidation,
  async (req, res) => {
    const { hairdresserId, date } = req.params;
    const { slots } = req.body;

    if (req.hairdresser.id !== hairdresserId)
      return res.status(403).json({ error: "Accès refusé." });

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `DELETE FROM availability
         WHERE hairdresser_id=$1 AND date=$2
           AND slot NOT IN (
             SELECT slot FROM appointments
             WHERE hairdresser_id=$1 AND date=$2 AND status='confirmed'
           )`,
        [hairdresserId, date]
      );
      if (slots.length) {
        await client.query(
          `INSERT INTO availability (hairdresser_id, date, slot)
           SELECT $1, $2, s.slot
           FROM unnest($3::varchar[]) AS s(slot)
           ON CONFLICT (hairdresser_id, date, slot) DO NOTHING`,
          [hairdresserId, date, slots]
        );
      }
      await client.query("COMMIT");
      logger.info({ hairdresserId, date, count: slots.length }, "Disponibilités mises à jour");
      res.json({ ok: true, slots });
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
  }
);

module.exports = router;
