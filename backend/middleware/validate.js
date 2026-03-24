// backend/middleware/validate.js
// Schémas express-validator réutilisables + middleware de gestion d'erreurs

const { body, param, query, validationResult } = require("express-validator");

// ── Middleware final — renvoie 422 si des erreurs existent ────────
function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      error: "Données invalides.",
      fields: errors.array().map(e => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

// ── Schémas réutilisables ─────────────────────────────────────────

const schemas = {
  // Auth
  login: [
    body("hairdresserId")
      .isIn(["y", "z"])
      .withMessage("Coiffeur inconnu."),
    body("pin")
      .matches(/^\d{4}$/)
      .withMessage("PIN : 4 chiffres exactement."),
  ],

  // Availability
  hairdresserId: [
    param("hairdresserId")
      .isIn(["y", "z"])
      .withMessage("Coiffeur inconnu."),
  ],
  availabilityDate: [
    param("date")
      .isDate({ format: "YYYY-MM-DD" })
      .withMessage("Date invalide (format YYYY-MM-DD).")
      .custom(v => {
        const today = new Date().toISOString().split("T")[0];
        if (v < today) throw new Error("Date dans le passé.");
        return true;
      }),
  ],
  availabilitySlots: [
    body("slots")
      .isArray({ min: 0, max: 17 })
      .withMessage("slots doit être un tableau de 0 à 17 éléments.")
      .custom(slots => {
        const VALID = ["09:00","09:30","10:00","10:30","11:00","11:30","12:00","12:30",
                       "14:00","14:30","15:00","15:30","16:00","16:30","17:00","17:30","18:00"];
        const bad = slots.filter(s => !VALID.includes(s));
        if (bad.length) throw new Error(`Créneaux invalides : ${bad.join(", ")}`);
        return true;
      }),
  ],

  // Booking
  createBooking: [
    body("hairdresserId")
      .isIn(["y", "z"])
      .withMessage("Coiffeur inconnu."),
    body("serviceId")
      .isIn(["coupe","barbe_ch","barbe","colo","lissage","liss_cp"])
      .withMessage("Service inconnu."),
    body("date")
      .isDate({ format: "YYYY-MM-DD" })
      .withMessage("Date invalide.")
      .custom(v => {
        const today = new Date().toISOString().split("T")[0];
        if (v < today) throw new Error("Impossible de réserver dans le passé.");
        const limit = new Date();
        limit.setDate(limit.getDate() + 14);
        if (v > limit.toISOString().split("T")[0]) throw new Error("Date trop éloignée (max 14 jours).");
        return true;
      }),
    body("slot")
      .matches(/^\d{2}:\d{2}$/)
      .withMessage("Format de créneau invalide (HH:MM)."),
    body("clientName")
      .trim()
      .isLength({ min: 2, max: 60 })
      .withMessage("Nom : 2 à 60 caractères.")
      .matches(/^[a-zA-ZÀ-ÿ\s\-']+$/)
      .withMessage("Nom : lettres uniquement."),
    body("clientPhone")
      .optional({ nullable: true, checkFalsy: true })
      .matches(/^[\d\s\+\-\.]{10,20}$/)
      .withMessage("Numéro de téléphone invalide."),
    body("clientEmail")
      .optional({ nullable: true, checkFalsy: true })
      .isEmail()
      .normalizeEmail()
      .withMessage("Email invalide."),
  ],

  bookingRef: [
    param("ref")
      .matches(/^ATL-[A-Z0-9]{6}$/)
      .withMessage("Référence invalide (format ATL-XXXXXX)."),
  ],

  bookingStatus: [
    body("status")
      .isIn(["done", "cancelled"])
      .withMessage("Statut invalide (done ou cancelled)."),
  ],

  dateQuery: [
    query("date")
      .optional()
      .isDate({ format: "YYYY-MM-DD" })
      .withMessage("Paramètre date invalide."),
  ],

  bookingsListQuery: [
    query("limit")
      .optional()
      .isInt({ min: 1, max: 500 })
      .withMessage("Paramètre limit invalide (1 à 500)."),
    query("offset")
      .optional()
      .isInt({ min: 0, max: 100000 })
      .withMessage("Paramètre offset invalide (0 à 100000)."),
  ],
};

module.exports = { schemas, handleValidation };
