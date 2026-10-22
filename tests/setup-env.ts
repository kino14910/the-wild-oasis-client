// Integration tests run against an in-memory PGlite (WASM PostgreSQL)
// instance, so the test database never touches the real Supabase project.
process.env.PGLITE_DATA_DIR = 'memory://'
delete process.env.DATABASE_URL
