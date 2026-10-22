import { eq } from 'drizzle-orm'
import { getDb } from '@/server/db/client'
import { profiles } from '@/server/db/schema'
import { ForbiddenError, UnauthorizedError } from '@/lib/errors'
import { isSupabaseConfigured } from '@/server/env'
import { createSupabaseServerClient } from './supabase-server'

export type CurrentProfile = {
  id: string
  fullName: string
  email: string
  role: 'guest' | 'admin'
  nationality: string | null
  countryFlag: string | null
  nationalId: string | null
  avatarUrl: string | null
}

function toProfile(row: typeof profiles.$inferSelect): CurrentProfile {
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

export async function getAuthUser() {
  if (!isSupabaseConfigured()) return null
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

export async function getCurrentProfile(): Promise<CurrentProfile | null> {
  const user = await getAuthUser()
  if (!user) return null

  const db = await getDb()
  const existing = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1)

  if (existing[0]) return toProfile(existing[0])

  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>
  const fullName =
    (typeof metadata.full_name === 'string' && metadata.full_name) ||
    (typeof metadata.name === 'string' && metadata.name) ||
    user.email ||
    'Guest'

  const [created] = await db
    .insert(profiles)
    .values({
      id: user.id,
      fullName,
      email: user.email ?? '',
      role: 'guest',
      avatarUrl:
        typeof metadata.avatar_url === 'string' ? metadata.avatar_url : null,
    })
    .onConflictDoNothing()
    .returning()

  if (created) return toProfile(created)

  const [raced] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1)
  return raced ? toProfile(raced) : null
}

export async function requireProfile(): Promise<CurrentProfile> {
  const profile = await getCurrentProfile()
  if (!profile) throw new UnauthorizedError()
  return profile
}

export async function requireAdmin(): Promise<CurrentProfile> {
  const profile = await requireProfile()
  if (profile.role !== 'admin') {
    throw new ForbiddenError('Admin access required')
  }
  return profile
}

export async function getProfileById(id: string): Promise<CurrentProfile | null> {
  const db = await getDb()
  const [row] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, id))
    .limit(1)
  return row ? toProfile(row) : null
}

export async function findProfileByEmail(email: string) {
  const db = await getDb()
  const [row] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.email, email.toLowerCase()))
    .limit(1)
  return row ?? null
}

export async function updateProfileRole(id: string, role: 'guest' | 'admin') {
  const db = await getDb()
  const [updated] = await db
    .update(profiles)
    .set({ role })
    .where(eq(profiles.id, id))
    .returning()
  return updated ? toProfile(updated) : null
}

export function assertBookingAccess(
  profile: CurrentProfile,
  booking: { profileId: string | null },
) {
  const isAdmin = profile.role === 'admin'
  const isOwner = booking.profileId === profile.id
  if (!isAdmin && !isOwner) {
    throw new ForbiddenError('You cannot access this reservation')
  }
}
