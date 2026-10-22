import { defineConfig, devices } from '@playwright/test'

const PORT = 3100
const BASE_URL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    // A production server is used because the Turbopack dev realm rejects
    // PGlite's URL-based WASM loading on some Node builds.
    command:
      'npm run db:migrate && npm run db:seed && npm run build && npx next start -p 3100',
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 300_000,
    env: {
      NODE_OPTIONS: '',
      NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'e2e-anon-key-placeholder',
      PGLITE_DATA_DIR: '.pglite/e2e',
    },
  },
})
