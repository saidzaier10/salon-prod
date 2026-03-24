-- Migration: enforce one confirmed appointment per hairdresser/date/slot
-- Safe for existing databases: removes duplicate confirmed records first.

BEGIN;

WITH ranked_conflicts AS (
  SELECT
    id,
    row_number() OVER (
      PARTITION BY hairdresser_id, date, slot
      ORDER BY created_at ASC, id ASC
    ) AS rn
  FROM appointments
  WHERE status = 'confirmed'
),
duplicates AS (
  SELECT id
  FROM ranked_conflicts
  WHERE rn > 1
)
UPDATE appointments
SET
  status = 'cancelled',
  cancelled_at = COALESCE(cancelled_at, NOW())
WHERE id IN (SELECT id FROM duplicates);

CREATE UNIQUE INDEX IF NOT EXISTS idx_appt_confirmed_unique_slot
  ON appointments (hairdresser_id, date, slot)
  WHERE status = 'confirmed';

COMMIT;
