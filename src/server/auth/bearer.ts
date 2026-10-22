import { createClient } from '@supabase/supabase-js'
import { eq } from 'drizzle-orm'
import { getDb } from '@/server/db/client'
import { profiles } from '@/server/db/schema'
import { env, isSupabaseConfigured } from '@/server/env'
import type { CurrentProfile } from './session'

// Verifies a Supabase access token sent by the admin SPA via the
// Authorization header and resolves the trusted server-side profile.
export async function getProfileFromBearer(
  request: Request,
): Promise<CurrentProfile | null> {
  if (!isSupabaseConfigured()) return null
  const header = request.headers.get('authorization')
  if (!header?.startsWith('Bearer ')) return null
  const token = header.slice(7)

  const supabase = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL!,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  )

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token)
  if (error || !user) return null

  const db = await getDb()
  const [row] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1)
  if (!row) return null

  return {
    id: row.id,
    fullName: row.fullName,
    email: row.email,
    role: row.role,
    nationality: row.nationality,
    countryFlag: row.countryFlag,
    nationalId: row.nationalId,
    avatarUrl: row.avatarUrl,
  }
}
