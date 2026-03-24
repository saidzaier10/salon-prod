-- Migration: add SQL guardrails for slot format and allowed business slots
-- Idempotent and safe for existing databases.

BEGIN;

-- Normalize common legacy format (e.g. 9:00 -> 09:00) before adding constraints.
UPDATE availability
SET slot = '0' || slot
WHERE slot ~ '^[0-9]:[0-9]{2}$';

UPDATE appointments
SET slot = '0' || slot
WHERE slot ~ '^[0-9]:[0-9]{2}$';

-- Fail fast if there are still invalid slot values.
DO $$
DECLARE
  bad_availability_count integer;
  bad_appointments_count integer;
BEGIN
  SELECT COUNT(*) INTO bad_availability_count
  FROM availability
  WHERE slot !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';

  IF bad_availability_count > 0 THEN
    RAISE EXCEPTION 'Migration aborted: % invalid slot values found in availability.', bad_availability_count;
  END IF;

  SELECT COUNT(*) INTO bad_appointments_count
  FROM appointments
  WHERE slot !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';

  IF bad_appointments_count > 0 THEN
    RAISE EXCEPTION 'Migration aborted: % invalid slot values found in appointments.', bad_appointments_count;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_availability_slot_format'
  ) THEN
    ALTER TABLE availability
      ADD CONSTRAINT chk_availability_slot_format
      CHECK (slot ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_appointments_slot_format'
  ) THEN
    ALTER TABLE appointments
      ADD CONSTRAINT chk_appointments_slot_format
      CHECK (slot ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_availability_slot_allowed'
  ) THEN
    ALTER TABLE availability
      ADD CONSTRAINT chk_availability_slot_allowed
      CHECK (
        slot IN (
          '09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30',
          '14:00','14:30','15:00','15:30','16:00','16:30','17:00','17:30','18:00'
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_appointments_slot_allowed'
  ) THEN
    ALTER TABLE appointments
      ADD CONSTRAINT chk_appointments_slot_allowed
      CHECK (
        slot IN (
          '09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30',
          '14:00','14:30','15:00','15:30','16:00','16:30','17:00','17:30','18:00'
        )
      );
  END IF;
END $$;

COMMIT;
