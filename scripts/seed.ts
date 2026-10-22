import { and, eq, sql } from 'drizzle-orm'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getDb } from '../src/server/db/client'
import { bookings, cabins, profiles, settings } from '../src/server/db/schema'
import { env, storagePublicUrl } from '../src/server/env'

type CabinSeed = {
  id: number
  name: string
  maxCapacity: number
  regularPrice: number
  discount: number
  description: string
}

const CABIN_SEEDS: CabinSeed[] = [
  {
    id: 1,
    name: '001',
    maxCapacity: 2,
    regularPrice: 25000,
    discount: 0,
    description:
      'Discover the ultimate luxury getaway for couples in this cozy cabin hidden away in the Italian Dolomites. Nestled in a quiet clearing, this cabin is the perfect escape from the hustle and bustle of city life. With its private hot tub and panoramic views, you can relax and unwind in style.',
  },
  {
    id: 2,
    name: '002',
    maxCapacity: 2,
    regularPrice: 35000,
    discount: 0,
    description:
      'Escape to the mountains in this charming cabin, perfect for a romantic retreat. Wake up to the sound of birdsong, spend your days hiking through the surrounding forests, and unwind in your private hot tub under the stars.',
  },
  {
    id: 3,
    name: '003',
    maxCapacity: 4,
    regularPrice: 30000,
    discount: 5000,
    description:
      'Family-friendly cabin with plenty of space for everyone. Two spacious bedrooms, a fully equipped kitchen and a wood-burning stove make this the perfect home base for your mountain adventures.',
  },
  {
    id: 4,
    name: '004',
    maxCapacity: 4,
    regularPrice: 50000,
    discount: 0,
    description:
      'Our most spacious cabin for small families. Floor-to-ceiling windows frame the mountain views, and the outdoor terrace with hot tub is the ideal spot for long summer evenings.',
  },
  {
    id: 5,
    name: '005',
    maxCapacity: 6,
    regularPrice: 35000,
    discount: 10000,
    description:
      'A true family retreat with room for six. Large living area, game closet and a private sauna make this cabin a favorite for groups who want both adventure and comfort.',
  },
  {
    id: 6,
    name: '006',
    maxCapacity: 6,
    regularPrice: 80000,
    discount: 0,
    description:
      'Our premium family cabin with designer interiors, a chef kitchen and an oversized hot tub on the deck. Perfect for celebrating special occasions in the mountains.',
  },
  {
    id: 7,
    name: '007',
    maxCapacity: 8,
    regularPrice: 60000,
    discount: 15000,
    description:
      'Room for the whole family in this generous cabin with four bedrooms and a huge shared living space. The wraparound porch offers views over the valley and the forest beyond.',
  },
  {
    id: 8,
    name: '008',
    maxCapacity: 10,
    regularPrice: 140000,
    discount: 0,
    description:
      'The flagship cabin of The Wild Oasis. Ten guests, five bedrooms, a private spa area and a chef-ready kitchen. This is where big families and friend groups create their best memories.',
  },
]

function shiftDate(base: Date, days: number): string {
  const date = new Date(base)
  date.setDate(date.getDate() + days)
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

async function seedSettings() {
  const db = await getDb()
  const [existing] = await db.select().from(settings).limit(1)
  const values = {
    minBookingLength: 1,
    maxBookingLength: 21,
    maxGuestsPerBooking: 10,
    breakfastPrice: 1500,
  }
  if (existing) {
    await db.update(settings).set(values).where(eq(settings.id, existing.id))
  } else {
    await db.insert(settings).values(values)
  }
  console.log('seeded settings')
}

async function seedCabins() {
  const db = await getDb()
  const baseUrl = env.NEXT_PUBLIC_SUPABASE_URL
  const imageFor = (cabin: CabinSeed) =>
    baseUrl
      ? storagePublicUrl(`cabin-${cabin.id.toString().padStart(3, '0')}.jpg`)
      : `/cabins/cabin-${cabin.id.toString().padStart(3, '0')}.jpg`

  for (const cabin of CABIN_SEEDS) {
    await db
      .insert(cabins)
      .values({
        id: cabin.id,
        name: cabin.name,
        maxCapacity: cabin.maxCapacity,
        regularPrice: cabin.regularPrice,
        discount: cabin.discount,
        description: cabin.description,
        image: imageFor(cabin),
        isActive: true,
      })
      .onConflictDoUpdate({
        target: cabins.id,
        set: {
          name: cabin.name,
          maxCapacity: cabin.maxCapacity,
          regularPrice: cabin.regularPrice,
          discount: cabin.discount,
          description: cabin.description,
          image: imageFor(cabin),
          isActive: true,
        },
      })
  }
  console.log(`seeded ${CABIN_SEEDS.length} cabins`)
}

async function resolveUserId(
  admin: SupabaseClient,
  email: string,
  password: string,
  fullName: string,
): Promise<string | null> {
  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  })
  if (created?.user) return created.user.id

  const { data: list } = await admin.auth.admin.listUsers()
  const existing = list?.users?.find((user) => user.email === email)
  if (existing) return existing.id

  console.log(`could not create demo user ${email}: ${error?.message}`)
  return null
}

async function seedDemoUsers(): Promise<string | null> {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    console.log('skipped demo users (SUPABASE_SERVICE_ROLE_KEY not set)')
    return null
  }

  const admin = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  )

  const demoUsers = [
    {
      email: 'guest@demo.wildoasis.test',
      password: 'demo-guest-1234',
      fullName: 'Demo Guest',
      role: 'guest' as const,
    },
    {
      email: 'admin@demo.wildoasis.test',
      password: 'demo-admin-1234',
      fullName: 'Demo Admin',
      role: 'admin' as const,
    },
  ]

  const db = await getDb()
  let guestProfileId: string | null = null

  for (const user of demoUsers) {
    const userId = await resolveUserId(
      admin,
      user.email,
      user.password,
      user.fullName,
    )
    if (!userId) continue
    await db
      .insert(profiles)
      .values({
        id: userId,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      })
      .onConflictDoUpdate({
        target: profiles.id,
        set: { role: user.role, fullName: user.fullName },
      })
    if (user.role === 'guest') guestProfileId = userId
  }

  console.log('seeded demo users')
  return guestProfileId
}

async function seedDemoBookings(guestProfileId: string | null) {
  const db = await getDb()
  const today = new Date()

  const plans = [
    { cabinId: 1, startOffset: -70, nights: 4, status: 'checked_out' as const },
    { cabinId: 2, startOffset: -30, nights: 3, status: 'checked_out' as const },
    { cabinId: 3, startOffset: -1, nights: 4, status: 'checked_in' as const },
    { cabinId: 4, startOffset: 0, nights: 3, status: 'confirmed' as const },
    { cabinId: 5, startOffset: 20, nights: 3, status: 'confirmed' as const },
    { cabinId: 6, startOffset: 45, nights: 2, status: 'pending' as const },
    { cabinId: 7, startOffset: 60, nights: 5, status: 'pending' as const },
    { cabinId: 8, startOffset: 90, nights: 7, status: 'pending' as const },
  ]

  for (const plan of plans) {
    const startDate = shiftDate(today, plan.startOffset)
    const endDate = shiftDate(today, plan.startOffset + plan.nights)

    const [cabin] = await db
      .select()
      .from(cabins)
      .where(eq(cabins.id, plan.cabinId))
      .limit(1)
    if (!cabin) continue

    const [existing] = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        and(eq(bookings.cabinId, plan.cabinId), eq(bookings.startDate, startDate)),
      )
      .limit(1)
    if (existing) continue

    const cabinPrice = (cabin.regularPrice - cabin.discount) * plan.nights
    const hasBreakfast = plan.cabinId % 2 === 0
    const numGuests = Math.min(2, cabin.maxCapacity)
    const extrasPrice = hasBreakfast ? 1500 * numGuests * plan.nights : 0

    await db.insert(bookings).values({
      startDate,
      endDate,
      numNights: plan.nights,
      numGuests,
      cabinId: plan.cabinId,
      profileId: guestProfileId,
      cabinPrice,
      extrasPrice,
      totalPrice: cabinPrice + extrasPrice,
      status: plan.status,
      hasBreakfast,
      isPaid: plan.status === 'checked_out',
      observations: 'Demo seed data',
    })
  }

  console.log('seeded demo bookings')
}

// Creates a profile row for every Supabase Auth user that does not have one
// yet. Existing projects usually have auth users but no profiles after the
// migration, which would leave the guest area empty.
async function backfillProfilesFromAuth(): Promise<number> {
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    console.log('skipped profile backfill (SUPABASE_SERVICE_ROLE_KEY not set)')
    return 0
  }

  const admin = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } },
  )

  const db = await getDb()
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 })
  if (error) {
    console.log(`profile backfill failed: ${error.message}`)
    return 0
  }

  let created = 0
  for (const user of data?.users ?? []) {
    const email = user.email
    if (!email) continue
    const localPart = email.includes('@')
      ? email.slice(0, email.indexOf('@'))
      : email
    const fullName =
      (user.user_metadata?.full_name as string | undefined) ?? localPart

    const [existing] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.id, user.id))
      .limit(1)
    if (existing) continue

    await db.insert(profiles).values({ id: user.id, fullName, email })
    created += 1
  }

  console.log(
    `profiles backfilled: ${created} created, ${data?.users?.length ?? 0} auth users scanned`,
  )
  return created
}

async function main() {
  const usersOnly = process.argv.includes('--users-only')

  if (usersOnly) {
    await backfillProfilesFromAuth()
    await seedDemoUsers()
    console.log('seed complete (users only)')
    process.exit(0)
  }

  await seedSettings()
  await seedCabins()
  const guestProfileId = await seedDemoUsers()
  await seedDemoBookings(guestProfileId)

  const db = await getDb()
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(cabins)
  console.log(`seed complete (${row?.count ?? 0} cabins)`)
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
