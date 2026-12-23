import { defineConfig } from '@playwright/test'
import { resolve } from 'node:path'

const baseURL = 'http://127.0.0.1:8792'
export default defineConfig({
  testMatch: '**/capture.ts',
  use: { baseURL },
  webServer: {
    cwd: resolve('.'),
    command: 'npm run build && tsx scripts/local.ts test 8792',
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10000 },
    url: baseURL + '/api/health',
    timeout: 90000,
  },
})
