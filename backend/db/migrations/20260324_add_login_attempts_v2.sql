BEGIN;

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

COMMIT;
