import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { sql } from 'drizzle-orm'
import { getDb } from '../src/server/db/client'

// Applies supabase/policies.sql against the configured database. The policies
// are Supabase-specific (auth.uid(), storage schema) and therefore live
// outside the portable drizzle migration chain.
async function main() {
  if (!process.env.DATABASE_URL) {
    console.error(
      'DATABASE_URL is required. Point it at your Supabase database before running this script.',
    )
    process.exit(1)
  }

  const db = await getDb()
  const policies = readFileSync(
    join(process.cwd(), 'supabase', 'policies.sql'),
    'utf8',
  )

  const statements = policies
    .split(/;\s*$/m)
    .map((statement) => statement.trim())
    .filter(Boolean)

  for (const statement of statements) {
    await db.execute(sql.raw(statement))
  }

  console.log(`applied ${statements.length} policy statements`)
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
