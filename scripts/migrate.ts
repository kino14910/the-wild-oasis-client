import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { sql } from 'drizzle-orm'

const MIGRATIONS_DIR = join(process.cwd(), 'drizzle')

async function main() {
  // Migrations need a real session (DDL plus multi-statement scripts), so a
  // direct connection is preferred over the transaction pooler. The environment
  // must be set before the database module is loaded, hence the dynamic import.
  if (process.env.DIRECT_URL) {
    process.env.DATABASE_URL = process.env.DIRECT_URL
  }

  const { execRawSql, getDb } = await import('../src/server/db/client')
  const { schemaMigrations } = await import('../src/server/db/schema')

  const db = await getDb()

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `)

  const appliedRows = await db
    .select({ filename: schemaMigrations.filename })
    .from(schemaMigrations)
  const applied = new Set(appliedRows.map((row) => row.filename))

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort()

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`skip ${file}`)
      continue
    }
    console.log(`apply ${file}`)
    const migration = readFileSync(join(MIGRATIONS_DIR, file), 'utf8')
    // Migration files are written to be idempotent so a partially applied
    // file can safely be re-run after fixing the underlying failure.
    await execRawSql(migration)
    await db
      .insert(schemaMigrations)
      .values({ filename: file })
      .onConflictDoNothing()
  }

  console.log('migrations complete')
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
