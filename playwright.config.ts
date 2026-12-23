import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:8791'
export default defineConfig({
  testMatch: '**/*.spec.ts',
  workers: 1,
  use: { baseURL },
  webServer: {
    command: 'npm run build && tsx scripts/local.ts test 8791',
    url: baseURL + '/api/health',
    timeout: 120000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10000 },
  },
})
