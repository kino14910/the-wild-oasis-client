-- Target schema part 3: booking integrity.
--
-- The whole-cabin booking model must reject overlapping reservations at the
-- database level. Two equivalent mechanisms are used depending on what the
-- server supports:
--
--   1. A partial exclusion constraint (preferred, needs btree_gist).
--   2. A BEFORE INSERT/UPDATE trigger that raises the same SQLSTATE 23P01.
--
-- Both report exclusion violations as SQLSTATE 23P01, which the application
-- maps to a "dates no longer available" conflict error. The service layer
-- additionally locks the cabin row (SELECT ... FOR UPDATE) while creating a
-- booking, so concurrent requests for the same cabin are serialized before
-- either mechanism runs.
--
-- The check-out date does not occupy inventory, hence the half-open
-- daterange '[)'.
--
-- Pre-flight check before applying this migration on an existing database
-- (must return zero rows, otherwise overlapping rows must be resolved first):
--
--   SELECT a.id, b.id FROM bookings a JOIN bookings b
--     ON a.id < b.id
--    AND a."cabinId" = b."cabinId"
--    AND a.status <> 'cancelled' AND b.status <> 'cancelled'
--    AND daterange(a."startDate", a."endDate", '[)')
--     && daterange(b."startDate", b."endDate", '[)');

CREATE OR REPLACE FUNCTION bookings_prevent_overlap() RETURNS trigger AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM 'cancelled' AND EXISTS (
    SELECT 1 FROM bookings b
    WHERE b."cabinId" = NEW."cabinId"
      AND b.id IS DISTINCT FROM NEW.id
      AND b.status <> 'cancelled'
      AND daterange(b."startDate", b."endDate", '[)')
        && daterange(NEW."startDate", NEW."endDate", '[)')
  ) THEN
    RAISE EXCEPTION 'Booking conflicts with an existing reservation for this cabin'
      USING ERRCODE = '23P01';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'btree_gist') THEN
    CREATE EXTENSION IF NOT EXISTS btree_gist;
    ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_no_overlap;
    ALTER TABLE bookings
      ADD CONSTRAINT bookings_no_overlap
      EXCLUDE USING gist (
        "cabinId" WITH =,
        daterange("startDate", "endDate", '[)') WITH &&
      ) WHERE (status <> 'cancelled');
  ELSE
    DROP TRIGGER IF EXISTS bookings_no_overlap_trigger ON bookings;
    CREATE TRIGGER bookings_no_overlap_trigger
      BEFORE INSERT OR UPDATE OF "startDate", "endDate", "cabinId", status ON bookings
      FOR EACH ROW EXECUTE FUNCTION bookings_prevent_overlap();
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS bookings_idempotency_key_key
  ON bookings ("idempotencyKey");

ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_profileId_fkey;
ALTER TABLE bookings
  ADD CONSTRAINT bookings_profileId_fkey
  FOREIGN KEY ("profileId") REFERENCES profiles(id) ON DELETE RESTRICT;
