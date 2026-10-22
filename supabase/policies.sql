-- Supabase Row Level Security policies for The Wild Oasis.
--
-- Apply with: npm run supabase:setup
--
-- The application itself authorizes every request through the server-side
-- business layer (Drizzle connection with service-level credentials). These
-- policies are defense in depth for clients that talk to Supabase directly
-- (browser anon key, admin SPA during transition, psql sessions).

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE cabins ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_status_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles self read" ON profiles;
CREATE POLICY "profiles self read" ON profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles self update" ON profiles;
CREATE POLICY "profiles self update" ON profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = 'guest');

DROP POLICY IF EXISTS "profiles self insert" ON profiles;
CREATE POLICY "profiles self insert" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id AND role = 'guest');

DROP POLICY IF EXISTS "cabins public read" ON cabins;
CREATE POLICY "cabins public read" ON cabins
  FOR SELECT USING ("isActive" = true);

DROP POLICY IF EXISTS "bookings own read" ON bookings;
CREATE POLICY "bookings own read" ON bookings
  FOR SELECT USING (auth.uid() = "profileId");

DROP POLICY IF EXISTS "bookings own insert" ON bookings;
CREATE POLICY "bookings own insert" ON bookings
  FOR INSERT WITH CHECK (auth.uid() = "profileId" AND status = 'pending');

DROP POLICY IF EXISTS "bookings own update" ON bookings;
CREATE POLICY "bookings own update" ON bookings
  FOR UPDATE USING (auth.uid() = "profileId")
  WITH CHECK (auth.uid() = "profileId");

DROP POLICY IF EXISTS "bookings own cancel" ON bookings;
CREATE POLICY "bookings own cancel" ON bookings
  FOR UPDATE USING (auth.uid() = "profileId")
  WITH CHECK (auth.uid() = "profileId" AND status IN ('cancelled'));

DROP POLICY IF EXISTS "status logs own read" ON booking_status_logs;
CREATE POLICY "status logs own read" ON booking_status_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.id = "bookingId" AND b."profileId" = auth.uid()
    )
  );

DROP POLICY IF EXISTS "payments own read" ON payments;
CREATE POLICY "payments own read" ON payments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.id = "bookingId" AND b."profileId" = auth.uid()
    )
  );

DROP POLICY IF EXISTS "settings public read" ON settings;
CREATE POLICY "settings public read" ON settings
  FOR SELECT USING (true);

-- Storage: cabin images are public to read; writes go through the
-- authenticated admin API only (service role), never the browser anon key.
INSERT INTO storage.buckets (id, name, public)
VALUES ('cabin-images', 'cabin-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "cabin images public read" ON storage.objects;
CREATE POLICY "cabin images public read" ON storage.objects
  FOR SELECT USING (bucket_id = 'cabin-images');
