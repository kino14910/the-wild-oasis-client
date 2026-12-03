import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite'
import { drizzle as drizzlePostgres } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { PGlite } from '@electric-sql/pglite'
import * as schema from './schema'

export type Database = Awaited<ReturnType<typeof createDb>>

let pgClient: postgres.Sql | null = null
let pgliteClient: PGlite | null = null

type PgliteArtifacts = {
  fsBundle: Blob
  pgliteWasmModule: WebAssembly.Module
  initdbWasmModule: WebAssembly.Module
}
let pgliteArtifacts: PgliteArtifacts | undefined

// Bundlers rewrite PGlite's `new URL("./pglite.data", import.meta.url)` into a
// URL from their own realm. Node's fs rejects that object with
// ERR_INVALID_ARG_TYPE. Supplying the artifacts from string paths keeps the
// embedded database working in bundled builds; plain Node/tsx keeps its
// default behavior when the files are not found.
function loadPgliteArtifacts(): PgliteArtifacts | undefined {
  if (pgliteArtifacts) return pgliteArtifacts
  try {
    const dist = join(
      process.cwd(),
      'node_modules',
      '@electric-sql',
      'pglite',
      'dist',
    )
    const dataPath = join(dist, 'pglite.data')
    const wasmPath = join(dist, 'pglite.wasm')
    const initdbPath = join(dist, 'initdb.wasm')
    if (![dataPath, wasmPath, initdbPath].every(existsSync)) return undefined
    pgliteArtifacts = {
      fsBundle: new Blob([new Uint8Array(readFileSync(dataPath))]),
      pgliteWasmModule: new WebAssembly.Module(readFileSync(wasmPath)),
      initdbWasmModule: new WebAssembly.Module(readFileSync(initdbPath)),
    }
    return pgliteArtifacts
  } catch {
    return undefined
  }
}

async function createDb() {
  const url = process.env.DATABASE_URL
  if (url) {
    const client = postgres(url, {
      ssl: 'require',
      max: 10,
      idle_timeout: 20,
      max_lifetime: 60 * 5,
      // The Supabase transaction pooler (port 6543) does not support
      // prepared statements; they must be disabled explicitly.
      prepare: !isTransactionPooler(url),
    })
    pgClient = client
    return drizzlePostgres(client, { schema })
  }

  const dataDir = process.env.PGLITE_DATA_DIR ?? '.pglite/dev'
  if (!dataDir.startsWith('memory://')) {
    mkdirSync(dirname(dataDir), { recursive: true })
  }
  const artifacts = loadPgliteArtifacts()
  const pglite = await PGlite.create(dataDir, artifacts ?? {})
  pgliteClient = pglite
  return drizzlePglite(pglite, { schema })
}

// Detects Supabase pooler URLs: port 6543 (transaction mode), or an explicit
// pgbouncer flag on the query string.
function isTransactionPooler(url: string): boolean {
  try {
    const parsed = new URL(url)
    if (parsed.port === '6543') return true
    return (
      parsed.searchParams.has('pgbouncer') ||
      parsed.searchParams.has('workaround')
    )
  } catch {
    return false
  }
}

const globalStore = globalThis as typeof globalThis & {
  __wildOasisDb?: Promise<Database>
}

export const dbReady: Promise<Database> = (globalStore.__wildOasisDb ??=
  createDb())

export async function getDb() {
  return dbReady
}

// Runs raw SQL that may contain multiple statements, which is what migration
// files look like. Drizzle's parameterized execute is used everywhere else.
export async function execRawSql(text: string): Promise<void> {
  await dbReady
  if (pgliteClient) {
    await pgliteClient.exec(text)
    return
  }
  if (pgClient) {
    await pgClient.unsafe(text)
    return
  }
  throw new Error('Database client is not initialized')
}
