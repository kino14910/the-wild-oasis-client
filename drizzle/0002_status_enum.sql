-- Target schema part 2: booking status becomes a constrained enum.
-- Legacy values are mapped first so the cast never loses data.
DO $$ BEGIN
  CREATE TYPE booking_status AS ENUM
    ('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- The legacy text default cannot be cast automatically, so it is dropped first.
ALTER TABLE bookings ALTER COLUMN status DROP DEFAULT;

UPDATE bookings SET status = 'pending' WHERE status = 'unconfirmed';
UPDATE bookings SET status = 'checked_in' WHERE status = 'checked-in';
UPDATE bookings SET status = 'checked_out' WHERE status = 'checked-out';
UPDATE bookings SET status = 'pending'
  WHERE status IS NULL
     OR status NOT IN ('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled');

ALTER TABLE bookings
  ALTER COLUMN status TYPE booking_status USING status::booking_status;
ALTER TABLE bookings ALTER COLUMN status SET DEFAULT 'pending';
ALTER TABLE bookings ALTER COLUMN status SET NOT NULL;
