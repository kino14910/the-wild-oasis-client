-- Target schema part 4: data backfill.
--
-- Links legacy guests to Supabase Auth identities by email. The auth.users
-- table only exists on Supabase, so the block is guarded to keep this
-- migration runnable on any PostgreSQL instance. Guests without a matching
-- auth user keep their legacy row untouched; their bookings keep the
-- historical guestId reference. New bookings always use profileId.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_namespace n
    JOIN pg_class c ON c.relnamespace = n.oid
    WHERE n.nspname = 'auth' AND c.relname = 'users'
  ) THEN
    INSERT INTO profiles (id, full_name, email, role, nationality, country_flag, national_id)
    SELECT u.id::uuid,
           g."fullName",
           g.email,
           'guest',
           g.nationality,
           g."countryFlag",
           g."nationalID"
    FROM guests g
    JOIN auth.users u ON lower(u.email) = lower(g.email)
    ON CONFLICT (id) DO NOTHING;

    UPDATE bookings b
    SET "profileId" = p.id
    FROM profiles p
    JOIN guests g ON lower(g.email) = lower(p.email)
    WHERE b."guestId" = g.id
      AND b."profileId" IS NULL;
  END IF;
END $$;
