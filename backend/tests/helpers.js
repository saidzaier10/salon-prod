// backend/tests/helpers.js
// Utilitaires partagés entre tous les tests

const jwt = require("jsonwebtoken");

process.env.JWT_SECRET          = "test-secret-key-not-for-prod-32chars-minimum";
process.env.JWT_EXPIRES_IN      = "1h";
process.env.CANCEL_DEADLINE_HOURS = "2";
process.env.MAX_PIN_ATTEMPTS    = "3";
process.env.NODE_ENV            = "test";
process.env.LOG_LEVEL           = "silent"; // Pas de logs dans les tests

// ── Mock pool PostgreSQL ──────────────────────────────────────────
const mockQuery = jest.fn();
const mockConnect = jest.fn(() => ({
  query:   mockQuery,
  release: jest.fn(),
}));

jest.mock("../db", () => ({
  pool: { query: mockQuery, connect: mockConnect },
}));

// ── Mock notifications ────────────────────────────────────────────
jest.mock("../services/notifications", () => ({
  notifyBookingConfirmed: jest.fn().mockResolvedValue(undefined),
  notifyBookingCancelled: jest.fn().mockResolvedValue(undefined),
  notifyReminder:         jest.fn().mockResolvedValue(undefined),
}));

// ── Mock logger (silence complet) ────────────────────────────────
jest.mock("../services/logger", () => ({
  logger:     { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
  httpLogger: (req, res, next) => next(),
}));

// ── Token JWT valide pour les tests admin ─────────────────────────
function makeToken(hairdresserId = "y", name = "Y") {
  return jwt.sign({ sub: hairdresserId, name }, process.env.JWT_SECRET, { expiresIn: "1h" });
}

// ── Reset des mocks entre chaque test ─────────────────────────────
beforeEach(() => {
  mockQuery.mockReset();
  mockConnect.mockClear();
});

module.exports = { mockQuery, mockConnect, makeToken };
