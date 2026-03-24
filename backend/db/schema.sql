-- ════════════════════════════════════════════════════════════════
--  L'Atelier — Schéma PostgreSQL
-- ════════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Coiffeurs ────────────────────────────────────────────────────
CREATE TABLE hairdressers (
  id           VARCHAR(10)  PRIMARY KEY,           -- 'y', 'z'
  name         VARCHAR(60)  NOT NULL,
  pin_hash     TEXT         NOT NULL,              -- bcrypt hash
  created_at   TIMESTAMPTZ  DEFAULT NOW()
);

-- ── Disponibilités ───────────────────────────────────────────────
CREATE TABLE availability (
  id               UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  hairdresser_id   VARCHAR(10)  NOT NULL REFERENCES hairdressers(id) ON DELETE CASCADE,
  date             DATE         NOT NULL,
  slot             VARCHAR(5)   NOT NULL,          -- '09:00'
  UNIQUE (hairdresser_id, date, slot)
);

CREATE INDEX idx_availability_date ON availability (hairdresser_id, date);

-- ── Rendez-vous ──────────────────────────────────────────────────
CREATE TYPE appt_status AS ENUM ('confirmed', 'done', 'cancelled');

CREATE TABLE appointments (
  id               UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  ref              VARCHAR(10)  NOT NULL UNIQUE,   -- 'ATL-XY4Z92'
  hairdresser_id   VARCHAR(10)  NOT NULL REFERENCES hairdressers(id),
  service_id       VARCHAR(20)  NOT NULL,
  date             DATE         NOT NULL,
  slot             VARCHAR(5)   NOT NULL,
  client_name      VARCHAR(60)  NOT NULL,
  client_phone     VARCHAR(20),
  client_email     VARCHAR(120),
  status           appt_status  DEFAULT 'confirmed',
  created_at       TIMESTAMPTZ  DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  DEFAULT NOW(),
  cancelled_at     TIMESTAMPTZ
);

CREATE INDEX idx_appt_date       ON appointments (hairdresser_id, date);
CREATE INDEX idx_appt_ref        ON appointments (ref);
CREATE INDEX idx_appt_status     ON appointments (status);
CREATE UNIQUE INDEX idx_appt_confirmed_unique_slot
  ON appointments (hairdresser_id, date, slot)
  WHERE status='confirmed';

-- Trigger updated_at automatique
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_appt_updated
  BEFORE UPDATE ON appointments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── Données initiales ────────────────────────────────────────────
-- Les PIN seront hashés par le script d'init (voir seed.js)
-- Exemples : Y → 1111, Z → 2222
-- INSERT INTO hairdressers (id, name, pin_hash) VALUES
--   ('y', 'Y', '<bcrypt_hash_1111>'),
--   ('z', 'Z', '<bcrypt_hash_2222>');

-- ── FIX 3 : Lockout PIN persistant (migration) ───────────────────────────
-- Remplace la Map JS en RAM par une table PostgreSQL.
-- Survit aux redemarrages, coherent en multi-instances.
CREATE TABLE IF NOT EXISTS login_attempts (
  hairdresser_id  VARCHAR(10)  PRIMARY KEY REFERENCES hairdressers(id) ON DELETE CASCADE,
  count           INT          NOT NULL DEFAULT 0,
  locked_until    TIMESTAMPTZ,
  updated_at      TIMESTAMPTZ  DEFAULT NOW()
);

-- Lockout scope per (account + source IP) to avoid global account DoS.
CREATE TABLE IF NOT EXISTS login_attempts_v2 (
  hairdresser_id  VARCHAR(10)  NOT NULL REFERENCES hairdressers(id) ON DELETE CASCADE,
  source_ip       TEXT         NOT NULL,
  count           INT          NOT NULL DEFAULT 0,
  locked_until    TIMESTAMPTZ,
  updated_at      TIMESTAMPTZ  DEFAULT NOW(),
  PRIMARY KEY (hairdresser_id, source_ip)
);

CREATE INDEX IF NOT EXISTS idx_login_attempts_v2_locked_until
  ON login_attempts_v2 (locked_until);

-- Fonction de nettoyage des lockouts expires (a appeler via CRON ou manuellement)
CREATE OR REPLACE FUNCTION cleanup_login_attempts() RETURNS void AS $$
BEGIN
  DELETE FROM login_attempts
  WHERE locked_until IS NOT NULL AND locked_until < NOW();

  DELETE FROM login_attempts_v2
  WHERE locked_until IS NOT NULL AND locked_until < NOW();
END;
$$ LANGUAGE plpgsql;