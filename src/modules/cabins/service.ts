import { and, asc, eq, gte, ne, sql } from 'drizzle-orm'
import { getDb } from '@/server/db/client'
import { bookings, cabins } from '@/server/db/schema'
import { ConflictError, NotFoundError } from '@/lib/errors'
import type {
  CreateCabinInput,
  UpdateCabinInput,
} from '@/modules/shared/schemas'

export type Cabin = typeof cabins.$inferSelect

export async function listCabins(options: { minCapacity?: number } = {}) {
  const db = await getDb()
  const conditions = [eq(cabins.isActive, true)]
  if (options.minCapacity) {
    conditions.push(gte(cabins.maxCapacity, options.minCapacity))
  }
  return db
    .select()
    .from(cabins)
    .where(and(...conditions))
    .orderBy(asc(cabins.name))
}

export async function getCabin(id: number): Promise<Cabin> {
  const db = await getDb()
  const [cabin] = await db
    .select()
    .from(cabins)
    .where(and(eq(cabins.id, id), eq(cabins.isActive, true)))
    .limit(1)
  if (!cabin) throw new NotFoundError('Cabin not found')
  return cabin
}

export async function getCabinForAdmin(id: number): Promise<Cabin> {
  const db = await getDb()
  const [cabin] = await db
    .select()
    .from(cabins)
    .where(eq(cabins.id, id))
    .limit(1)
  if (!cabin) throw new NotFoundError('Cabin not found')
  return cabin
}

export async function listCabinsForAdmin() {
  const db = await getDb()
  return db.select().from(cabins).orderBy(asc(cabins.id))
}

export async function createCabin(input: CreateCabinInput): Promise<Cabin> {
  const db = await getDb()
  const [cabin] = await db.insert(cabins).values(input).returning()
  if (!cabin) throw new Error('Cabin could not be created')
  return cabin
}

export async function updateCabin(
  id: number,
  input: UpdateCabinInput,
): Promise<Cabin> {
  const db = await getDb()
  const [cabin] = await db
    .update(cabins)
    .set(input)
    .where(eq(cabins.id, id))
    .returning()
  if (!cabin) throw new NotFoundError('Cabin not found')
  return cabin
}

export async function deleteCabin(id: number): Promise<void> {
  const db = await getDb()
  await db.transaction(async (tx) => {
    const [cabin] = await tx
      .select()
      .from(cabins)
      .where(eq(cabins.id, id))
      .for('update')
      .limit(1)
    if (!cabin) throw new NotFoundError('Cabin not found')

    const [active] = await tx
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        and(
          eq(bookings.cabinId, id),
          ne(bookings.status, 'cancelled'),
          sql`${bookings.endDate} >= current_date`,
        ),
      )
      .limit(1)

    if (active) {
      throw new ConflictError('Cabin still has active reservations')
    }

    await tx.delete(cabins).where(eq(cabins.id, id))
  })
}
